/**
 * Client Stripe minimal (API REST officielle, sans SDK).
 *
 * NOX ACADEMY ne voit jamais un numéro de carte : la saisie a lieu sur la page
 * Checkout hébergée par Stripe, et seuls des identifiants (session, abonnement,
 * client) sont manipulés ici.
 */

const API_BASE = 'https://api.stripe.com/v1';
const TIMEOUT_MS = 15000;

export class StripeError extends Error {
  constructor(message, { status = 0, type = null, code = null } = {}) {
    super(message);
    this.name = 'StripeError';
    this.status = status;
    this.type = type;
    this.code = code;
  }
}

function appendParam(out, key, value) {
  if (value === undefined || value === null) return;
  if (Array.isArray(value)) {
    value.forEach((item, index) => appendParam(out, `${key}[${index}]`, item));
    return;
  }
  if (typeof value === 'object') {
    for (const [childKey, childValue] of Object.entries(value)) {
      appendParam(out, `${key}[${childKey}]`, childValue);
    }
    return;
  }
  out.push([key, String(value)]);
}

export function toForm(params = {}) {
  const pairs = [];
  for (const [key, value] of Object.entries(params)) appendParam(pairs, key, value);
  return new URLSearchParams(pairs).toString();
}

async function stripeRequest(path, { method = 'POST', params, secretKey, idempotencyKey } = {}) {
  if (!secretKey) throw new StripeError('Clé Stripe absente.', { code: 'cle_absente' });

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${secretKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
        ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
      },
      body: method === 'GET' ? undefined : toForm(params || {}),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    throw new StripeError('Stripe est injoignable pour le moment.', {
      code: error?.name === 'TimeoutError' ? 'delai_depasse' : 'reseau',
    });
  }

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    throw new StripeError(data?.error?.message || `Erreur Stripe (${response.status}).`, {
      status: response.status,
      type: data?.error?.type || null,
      code: data?.error?.code || null,
    });
  }

  return data;
}

/** Crée une session Checkout hébergée par Stripe (abonnement récurrent). */
export function createCheckoutSession({
  config,
  planId,
  planName,
  amount,
  interval,
  userId,
  email,
  successUrl,
  cancelUrl,
}) {
  const plan = config.plans[planId];
  return stripeRequest('/checkout/sessions', {
    secretKey: config.secretKey,
    params: {
      mode: 'subscription',
      locale: 'fr',
      client_reference_id: String(userId),
      customer_email: email,
      success_url: successUrl,
      cancel_url: cancelUrl,
      allow_promotion_codes: 'true',
      billing_address_collection: 'auto',
      // Aucun `payment_method_types` : Stripe Checkout affiche automatiquement
      // tous les moyens de paiement activés sur le compte (carte, Apple Pay,
      // Google Pay, SEPA, PayPal…).
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: config.currency,
            unit_amount: amount ?? plan.amount,
            recurring: { interval: interval ?? plan.interval },
            product_data: {
              name: `NOX ACADEMY Premium — ${planName || planId}`,
              description: 'Accès complet aux parcours Premium de NOX ACADEMY.',
            },
          },
        },
      ],
      subscription_data: {
        metadata: { userId: String(userId), plan: planId },
      },
      metadata: { userId: String(userId), plan: planId },
    },
  });
}

export function createPortalSession({ config, customerId, returnUrl }) {
  return stripeRequest('/billing_portal/sessions', {
    secretKey: config.secretKey,
    params: { customer: customerId, return_url: returnUrl },
  });
}

export function retrieveCheckoutSession({ config, sessionId }) {
  return stripeRequest(`/checkout/sessions/${encodeURIComponent(sessionId)}`, {
    method: 'GET',
    secretKey: config.secretKey,
  });
}

export function retrieveSubscription({ config, subscriptionId }) {
  return stripeRequest(`/subscriptions/${encodeURIComponent(subscriptionId)}`, {
    method: 'GET',
    secretKey: config.secretKey,
  });
}

/* ------------------------------------------------- moyens de paiement du compte */

const METHOD_LABELS = {
  card: 'Carte bancaire',
  link: 'Link',
  paypal: 'PayPal',
  sepa_debit: 'Prélèvement SEPA',
  bancontact: 'Bancontact',
  ideal: 'iDEAL',
  sofort: 'Sofort',
  giropay: 'giropay',
  eps: 'EPS',
  p24: 'Przelewy24',
  twint: 'TWINT',
  blik: 'BLIK',
  wechat_pay: 'WeChat Pay',
  alipay: 'Alipay',
  amazon_pay: 'Amazon Pay',
  apple_pay: 'Apple Pay',
  google_pay: 'Google Pay',
};

let methodsCache = { at: 0, value: null };

/**
 * Liste les moyens de paiement activés sur le compte Stripe.
 * En cas d'indisponibilité, on retombe sur la carte bancaire (toujours proposée).
 */
export async function fetchPaymentMethods({ config, now = Date.now() } = {}) {
  if (!config?.enabled) return ['Carte bancaire'];
  if (methodsCache.value && now - methodsCache.at < 10 * 60 * 1000) return methodsCache.value;

  try {
    const data = await stripeRequest('/payment_method_configurations?limit=1', {
      method: 'GET',
      secretKey: config.secretKey,
    });
    const configuration = data?.data?.[0];
    const labels = [];
    if (configuration) {
      for (const [key, value] of Object.entries(configuration)) {
        if (key === 'card') {
          labels.push('Carte bancaire');
          continue;
        }
        const preference = value?.display_preference?.value;
        const available = value?.available;
        if (preference === 'on' && available !== false && METHOD_LABELS[key]) {
          labels.push(METHOD_LABELS[key]);
        }
      }
    }
    const value = labels.length ? labels : ['Carte bancaire'];
    methodsCache = { at: now, value };
    return value;
  } catch {
    return ['Carte bancaire'];
  }
}

export function resetPaymentMethodsCache() {
  methodsCache = { at: 0, value: null };
}
