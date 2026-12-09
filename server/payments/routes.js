import express from 'express';
import { premiumPlans } from '../content.js';
import { requireAuth } from '../auth.js';
import { db } from '../db.js';
import { PAYMENT_REASONS, paymentsConfig, priceLabel } from './config.js';
import { parseEvent, verifyStripeSignature } from './webhook.js';
import {
  StripeError,
  createCheckoutSession,
  createPortalSession,
  fetchPaymentMethods,
  retrieveCheckoutSession,
  retrieveSubscription,
} from './stripe.js';
import {
  getCheckout,
  getMembership,
  publicMembership,
  recordEvent,
  saveCheckout,
  saveMembership,
  updateCheckoutStatus,
} from './store.js';

export const paymentsRouter = express.Router();

/* ---------------------------------------------------------------- utilitaires */

function publicBaseUrl(req) {
  const configured = String(process.env.APP_PUBLIC_URL || '').trim().replace(/\/+$/, '');
  if (configured) return configured;
  return `${req.protocol}://${req.get('host')}`;
}

function idOf(value) {
  if (!value) return null;
  if (typeof value === 'string') return value;
  return value.id || null;
}

function userIdFromMetadata(metadata, fallback = null) {
  const raw = metadata?.userId ?? fallback;
  const parsed = Number.parseInt(String(raw ?? ''), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function labelForPlan(planId) {
  const plan = planId ? paymentsConfig.plans[planId] : null;
  if (!plan) return null;
  return priceLabel(plan.amount, paymentsConfig.currency);
}

/** Catalogue envoyé au navigateur : prix réels, jamais de secret. */
export function planCatalog() {
  return premiumPlans.map((plan) => {
    const config = paymentsConfig.plans[plan.id] || {};
    return {
      ...plan,
      price: config.amount ? priceLabel(config.amount, paymentsConfig.currency) : plan.price,
      amount: config.amount ?? null,
      currency: paymentsConfig.currency,
      interval: config.interval || null,
    };
  });
}

/* ------------------------------------------------------- application d'un état */

function applySubscription(subscription, eventType) {
  const userId = userIdFromMetadata(subscription?.metadata);
  if (!userId) return { outcome: 'utilisateur_inconnu', userId: null };

  const planId = subscription.metadata?.plan || null;
  saveMembership({
    userId,
    status: String(subscription.status || 'incomplete'),
    plan: planId,
    priceLabel: labelForPlan(planId),
    customerId: idOf(subscription.customer),
    subscriptionId: subscription.id || null,
    currentPeriodEnd: subscription.current_period_end || null,
    cancelAtPeriodEnd: Boolean(subscription.cancel_at_period_end),
    eventType,
  });

  const active = ['active', 'trialing'].includes(subscription.status);
  return { outcome: active ? 'premium_actif' : `statut_${subscription.status}`, userId };
}

/**
 * Applique un événement Stripe déjà authentifié.
 * Aucun chemin de ce fichier ne débloque Premium sans paiement confirmé.
 */
export function applyStripeEvent(event) {
  const type = event?.type || '';
  const object = event?.data?.object || {};

  switch (type) {
    case 'checkout.session.completed': {
      const userId = userIdFromMetadata(object.metadata, object.client_reference_id);
      const paid = object.payment_status === 'paid' || object.payment_status === 'no_payment_required';
      updateCheckoutStatus(object.id, paid ? 'paid' : String(object.payment_status || 'incomplete'));
      if (!userId) return { outcome: 'utilisateur_inconnu', userId: null };
      if (!paid) return { outcome: 'paiement_non_confirme', userId };

      const planId = object.metadata?.plan || null;
      saveMembership({
        userId,
        status: 'active',
        plan: planId,
        priceLabel: labelForPlan(planId),
        customerId: idOf(object.customer),
        subscriptionId: idOf(object.subscription),
        eventType: type,
      });
      return { outcome: 'premium_active', userId };
    }

    case 'checkout.session.async_payment_failed': {
      const userId = userIdFromMetadata(object.metadata, object.client_reference_id);
      updateCheckoutStatus(object.id, 'failed');
      return { outcome: 'paiement_echoue', userId };
    }

    case 'checkout.session.expired': {
      const userId = userIdFromMetadata(object.metadata, object.client_reference_id);
      updateCheckoutStatus(object.id, 'expired');
      return { outcome: 'session_expiree', userId };
    }

    case 'customer.subscription.created':
    case 'customer.subscription.updated':
      return applySubscription(object, type);

    case 'customer.subscription.deleted': {
      const userId = userIdFromMetadata(object.metadata);
      if (!userId) return { outcome: 'utilisateur_inconnu', userId: null };
      saveMembership({
        userId,
        status: 'canceled',
        plan: object.metadata?.plan || null,
        customerId: idOf(object.customer),
        subscriptionId: object.id || null,
        currentPeriodEnd: object.current_period_end || null,
        cancelAtPeriodEnd: true,
        eventType: type,
      });
      return { outcome: 'abonnement_annule', userId };
    }

    case 'invoice.paid': {
      const metadata = object.subscription_details?.metadata || {};
      const userId = userIdFromMetadata(metadata);
      if (!userId) return { outcome: 'utilisateur_inconnu', userId: null };
      const periodEnd = object.lines?.data?.[0]?.period?.end || object.period_end || null;
      saveMembership({
        userId,
        status: 'active',
        plan: metadata.plan || null,
        priceLabel: labelForPlan(metadata.plan),
        customerId: idOf(object.customer),
        subscriptionId: idOf(object.subscription),
        currentPeriodEnd: periodEnd,
        cancelAtPeriodEnd: false,
        eventType: type,
      });
      return { outcome: 'paiement_confirme', userId };
    }

    case 'invoice.payment_failed': {
      const metadata = object.subscription_details?.metadata || {};
      const userId = userIdFromMetadata(metadata);
      if (!userId) return { outcome: 'utilisateur_inconnu', userId: null };
      saveMembership({
        userId,
        status: 'past_due',
        plan: metadata.plan || null,
        customerId: idOf(object.customer),
        subscriptionId: idOf(object.subscription),
        currentPeriodEnd: object.period_end || null,
        cancelAtPeriodEnd: false,
        eventType: type,
      });
      return { outcome: 'paiement_refuse', userId };
    }

    default:
      return { outcome: 'evenement_ignore', userId: null };
  }
}

/* ------------------------------------------------------------------- webhook */

paymentsRouter.post('/billing/webhook', async (req, res) => {
  const config = paymentsConfig;
  if (!config.webhookSecret) {
    return res.status(503).json({ error: 'webhook_non_configure' });
  }

  const raw = Buffer.isBuffer(req.body)
    ? req.body
    : Buffer.from(typeof req.body === 'string' ? req.body : JSON.stringify(req.body ?? {}));

  const verdict = verifyStripeSignature({
    payload: raw,
    header: req.headers['stripe-signature'],
    secret: config.webhookSecret,
  });
  if (!verdict.ok) {
    console.warn(`[billing] webhook rejeté (${verdict.reason})`);
    return res.status(400).json({ error: 'signature_invalide', reason: verdict.reason });
  }

  const event = parseEvent(raw);
  if (!event) return res.status(400).json({ error: 'evenement_invalide' });

  if (!recordEvent({ eventId: event.id, type: event.type })) {
    return res.status(200).json({ received: true, duplicate: true });
  }

  try {
    const result = applyStripeEvent(event);

    /*
     * La session Checkout ne transporte pas la date de renouvellement. On la
     * demande à Stripe (donnée réelle du prestataire) ; en cas d'échec on
     * laisse la valeur vide plutôt que d'inventer une date.
     */
    if (result.outcome === 'premium_active' && result.userId && paymentsConfig.enabled) {
      const membership = getMembership(result.userId);
      if (membership && !membership.current_period_end && membership.stripe_subscription_id) {
        try {
          const subscription = await retrieveSubscription({
            config: paymentsConfig,
            subscriptionId: membership.stripe_subscription_id,
          });
          applySubscription(subscription, 'sync_periode');
        } catch (error) {
          console.warn('[billing] date de renouvellement différée:', error.message);
        }
      }
    }
    db.prepare('UPDATE billing_events SET outcome = ?, user_id = ? WHERE stripe_event_id = ?').run(
      result.outcome,
      result.userId ?? null,
      event.id,
    );
    console.log(`[billing] ${event.type} → ${result.outcome}`);
    return res.status(200).json({ received: true, outcome: result.outcome });
  } catch (error) {
    // On retire la trace pour laisser Stripe réessayer l'événement.
    db.prepare('DELETE FROM billing_events WHERE stripe_event_id = ?').run(event.id);
    console.error('[billing] échec du traitement:', error.message);
    return res.status(500).json({ error: 'traitement_impossible' });
  }
});

/* -------------------------------------------------------------------- statut */

paymentsRouter.get('/billing/status', async (req, res) => {
  const config = paymentsConfig;
  const membership = req.user ? publicMembership(getMembership(req.user.id)) : null;
  let paymentMethods = ['Carte bancaire'];
  if (config.enabled) {
    paymentMethods = await fetchPaymentMethods({ config });
  }

  res.json({
    provider: 'stripe',
    enabled: config.enabled,
    mode: config.mode,
    reason: config.reason,
    reasonLabel: config.reason ? PAYMENT_REASONS[config.reason] || null : null,
    missing: config.missing,
    currency: config.currency,
    plans: planCatalog(),
    paymentMethods,
    membership,
    hostedCheckout: true,
    cardDataStored: false,
    renewalNotice: 'Renouvellement automatique — résiliable à tout moment depuis votre espace.',
  });
});

/* ------------------------------------------------------------------ checkout */

paymentsRouter.post('/billing/checkout', requireAuth, async (req, res) => {
  const config = paymentsConfig;
  const planId = String(req.body?.plan || 'monthly');
  if (!config.plans[planId]) {
    return res.status(400).json({ error: 'offre_inconnue' });
  }
  if (!config.enabled) {
    return res.status(503).json({
      error: 'paiements_non_actives',
      reason: config.reason,
      message: config.reasonLabel,
      missing: config.missing,
    });
  }

  const plan = premiumPlans.find((item) => item.id === planId);
  const base = publicBaseUrl(req);

  try {
    const session = await createCheckoutSession({
      config,
      planId,
      planName: plan?.name || planId,
      userId: req.user.id,
      email: req.user.email,
      successUrl: `${base}/premium/merci?session_id={CHECKOUT_SESSION_ID}`,
      cancelUrl: `${base}/premium/annule`,
    });
    saveCheckout({ sessionId: session.id, userId: req.user.id, plan: planId });
    return res.status(201).json({ url: session.url, id: session.id, mode: config.mode });
  } catch (error) {
    console.error('[billing] création de session impossible:', error.message);
    const status = error instanceof StripeError && error.status === 401 ? 502 : 502;
    return res.status(status).json({
      error: 'stripe_indisponible',
      message: 'Le prestataire de paiement est momentanément indisponible. Aucun montant n’a été débité.',
    });
  }
});

/* ------------------------------------------------------------ portail client */

paymentsRouter.post('/billing/portal', requireAuth, async (req, res) => {
  const config = paymentsConfig;
  if (!config.enabled) {
    return res.status(503).json({ error: 'paiements_non_actives', message: config.reasonLabel });
  }
  const membership = getMembership(req.user.id);
  if (!membership?.stripe_customer_id) {
    return res.status(409).json({
      error: 'aucun_abonnement',
      message: 'Aucun abonnement Stripe n’est associé à ce compte.',
    });
  }

  try {
    const session = await createPortalSession({
      config,
      customerId: membership.stripe_customer_id,
      returnUrl: `${publicBaseUrl(req)}/premium`,
    });
    return res.json({ url: session.url });
  } catch (error) {
    console.error('[billing] portail indisponible:', error.message);
    return res.status(502).json({
      error: 'portail_indisponible',
      message:
        'Le portail de gestion d’abonnement n’est pas encore activé sur le compte Stripe. Contactez le support NOX ACADEMY pour modifier ou résilier votre abonnement.',
    });
  }
});

/* ------------------------------------------------- session de confirmation */

paymentsRouter.get('/billing/session/:id', requireAuth, async (req, res) => {
  const row = getCheckout(req.params.id);
  if (!row || row.user_id !== req.user.id) {
    return res.status(404).json({ error: 'session_inconnue' });
  }

  let membership = publicMembership(getMembership(req.user.id));

  // Filet de sécurité : si le webhook n'est pas encore arrivé, on demande
  // confirmation directement à Stripe (jamais une décision locale).
  if (paymentsConfig.enabled && !membership.active && row.status !== 'failed' && row.status !== 'expired') {
    try {
      const session = await retrieveCheckoutSession({ config: paymentsConfig, sessionId: row.session_id });
      if (session?.payment_status === 'paid' && session.subscription) {
        const subscription = await retrieveSubscription({
          config: paymentsConfig,
          subscriptionId: idOf(session.subscription),
        });
        applySubscription(subscription, 'confirmation_serveur');
        updateCheckoutStatus(row.session_id, 'paid');
      }
      membership = publicMembership(getMembership(req.user.id));
    } catch (error) {
      console.warn('[billing] confirmation différée:', error.message);
    }
  }

  return res.json({
    session: { id: row.session_id, plan: row.plan, status: row.status },
    membership,
    enabled: paymentsConfig.enabled,
  });
});
