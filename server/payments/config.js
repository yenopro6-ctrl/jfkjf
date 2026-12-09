/**
 * Configuration du paiement Stripe.
 *
 * Règle de sécurité : aucun paiement réel n'est activé tant que le compte du
 * représentant légal n'est pas explicitement approuvé (PAYMENTS_LIVE_APPROVED).
 * Les clés de test (sk_test_…) permettent de valider tout le parcours sans
 * débiter personne.
 */

const DEFAULT_PLANS = {
  monthly: { amount: 990, interval: 'month', label: '9,90 €' },
  yearly: { amount: 7900, interval: 'year', label: '79 €' },
};

function positiveInt(value, fallback) {
  const parsed = Number.parseInt(String(value ?? ''), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export const PAYMENT_REASONS = {
  non_configure: 'Le paiement en ligne n’est pas encore configuré sur ce serveur.',
  mode_live_non_approuve:
    'Les paiements réels sont désactivés en attendant la validation du compte du représentant légal.',
  cle_invalide: 'La clé Stripe fournie n’a pas un format reconnu.',
};

/** Résout la configuration à partir d'un environnement (testable isolément). */
export function resolvePaymentsConfig(env = process.env) {
  const secretKey = String(env.STRIPE_SECRET_KEY || '').trim();
  const webhookSecret = String(env.STRIPE_WEBHOOK_SECRET || '').trim();
  const publishableKey = String(env.STRIPE_PUBLISHABLE_KEY || '').trim();
  const liveApproved = String(env.PAYMENTS_LIVE_APPROVED || '').trim().toLowerCase() === 'true';
  const currency = String(env.PREMIUM_CURRENCY || 'eur').trim().toLowerCase();

  const plans = {
    monthly: {
      ...DEFAULT_PLANS.monthly,
      amount: positiveInt(env.PREMIUM_MONTHLY_CENTS, DEFAULT_PLANS.monthly.amount),
    },
    yearly: {
      ...DEFAULT_PLANS.yearly,
      amount: positiveInt(env.PREMIUM_YEARLY_CENTS, DEFAULT_PLANS.yearly.amount),
    },
  };

  const missing = [];
  if (!secretKey) missing.push('STRIPE_SECRET_KEY');
  if (!webhookSecret) missing.push('STRIPE_WEBHOOK_SECRET');

  const liveKey = secretKey.startsWith('sk_live_') || secretKey.startsWith('rk_live_');
  const knownKey = /^(sk|rk)_(test|live)_/.test(secretKey);

  let reason = null;
  if (missing.length) reason = 'non_configure';
  else if (!knownKey) reason = 'cle_invalide';
  else if (liveKey && !liveApproved) reason = 'mode_live_non_approuve';

  return {
    enabled: reason === null,
    reason,
    reasonLabel: reason ? PAYMENT_REASONS[reason] : null,
    mode: liveKey ? 'live' : 'test',
    missing,
    currency,
    plans,
    secretKey,
    webhookSecret,
    publishableKey,
    liveApproved,
    provider: 'stripe',
  };
}

export const paymentsConfig = resolvePaymentsConfig();

/** Libellé lisible du prix, dérivé du montant réellement envoyé à Stripe. */
export function priceLabel(amount, currency) {
  const value = amount / 100;
  if (currency.toLowerCase() === 'eur') {
    return `${value.toFixed(2).replace('.', ',')} €`;
  }
  return `${value.toFixed(2)} ${currency.toUpperCase()}`;
}
