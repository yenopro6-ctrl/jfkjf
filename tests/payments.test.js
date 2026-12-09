// Paiement NOX ACADEMY : configuration, signature du webhook, activation
// conditionnelle du Premium, idempotence, paiement refusé et annulation.
// Aucun appel réseau vers Stripe : les événements sont signés localement.

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolvePaymentsConfig } from '../server/payments/config.js';
import { signPayload, verifyStripeSignature } from '../server/payments/webhook.js';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const SECRET = 'whsec_test_nox_academy';
const failures = [];
let passed = 0;

function check(name, condition, detail = '') {
  if (condition) {
    passed += 1;
    console.log(`  ✓ ${name}`);
  } else {
    failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
    console.log(`  ✗ ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

/* ------------------------------------------------------------- 1. config */

const unconfigured = resolvePaymentsConfig({});
check(
  'sans clés : paiement désactivé',
  unconfigured.enabled === false && unconfigured.reason === 'non_configure',
  JSON.stringify({ enabled: unconfigured.enabled, reason: unconfigured.reason }),
);
check(
  'sans clés : variables manquantes listées',
  unconfigured.missing.includes('STRIPE_SECRET_KEY') && unconfigured.missing.includes('STRIPE_WEBHOOK_SECRET'),
);

const liveUnapproved = resolvePaymentsConfig({ STRIPE_SECRET_KEY: 'sk_live_abc', STRIPE_WEBHOOK_SECRET: SECRET });
check(
  'clé live sans approbation : paiements réels bloqués',
  liveUnapproved.enabled === false && liveUnapproved.reason === 'mode_live_non_approuve',
);

const liveApproved = resolvePaymentsConfig({
  STRIPE_SECRET_KEY: 'sk_live_abc',
  STRIPE_WEBHOOK_SECRET: SECRET,
  PAYMENTS_LIVE_APPROVED: 'true',
});
check('clé live approuvée : activée en mode live', liveApproved.enabled === true && liveApproved.mode === 'live');

const testConfig = resolvePaymentsConfig({
  STRIPE_SECRET_KEY: 'sk_test_abc',
  STRIPE_WEBHOOK_SECRET: SECRET,
  STRIPE_PUBLISHABLE_KEY: 'pk_test_abc',
});
check('clé de test : activée en mode test', testConfig.enabled === true && testConfig.mode === 'test');

/* ------------------------------------------------- 2. signature webhook */

const body = JSON.stringify({ id: 'evt_unit', type: 'invoice.paid' });
const goodHeader = signPayload({ payload: body, secret: SECRET });

check('signature valide acceptée', verifyStripeSignature({ payload: body, header: goodHeader, secret: SECRET }).ok === true);
check(
  'signature falsifiée refusée',
  verifyStripeSignature({ payload: body, header: signPayload({ payload: body, secret: 'whsec_autre' }), secret: SECRET })
    .reason === 'signature_invalide',
);
check(
  'corps modifié refusé',
  verifyStripeSignature({
    payload: body.replace('invoice.paid', 'invoice.payment_failed'),
    header: goodHeader,
    secret: SECRET,
  }).ok === false,
);
check(
  'horodatage expiré refusé',
  verifyStripeSignature({
    payload: body,
    header: signPayload({ payload: body, secret: SECRET, timestamp: Math.floor(Date.now() / 1000) - 3600 }),
    secret: SECRET,
  }).reason === 'horodatage_expire',
);
check('signature absente refusée', verifyStripeSignature({ payload: body, secret: SECRET }).reason === 'signature_absente');

/* -------------------------------------------------------------- serveurs */

function tempDataDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'nox-pay-'));
}

async function startServer({ port, env }) {
  const child = spawn(process.execPath, ['server/index.js'], {
    cwd: root,
    env: { ...process.env, NODE_ENV: 'test', PORT: String(port), DATA_DIR: tempDataDir(), ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let log = '';
  child.stdout.on('data', (chunk) => {
    log += chunk;
  });
  child.stderr.on('data', (chunk) => {
    log += chunk;
  });
  const base = `http://127.0.0.1:${port}`;
  for (let attempt = 0; attempt < 160; attempt += 1) {
    try {
      const response = await fetch(`${base}/api/health`);
      if (response.ok) return { child, base, log: () => log };
    } catch {
      /* serveur pas encore prêt */
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  child.kill();
  throw new Error(`serveur non démarré: ${log.slice(-400)}`);
}

function makeClient(base) {
  let cookie = '';
  async function call(pathname, { method = 'GET', body: payload } = {}) {
    const response = await fetch(`${base}${pathname}`, {
      method,
      headers: {
        ...(payload ? { 'content-type': 'application/json' } : {}),
        ...(cookie ? { cookie } : {}),
      },
      body: payload ? JSON.stringify(payload) : undefined,
      redirect: 'manual',
    });
    for (const entry of response.headers.getSetCookie?.() || []) {
      const pair = entry.split(';')[0];
      if (pair.startsWith('nox_session=')) cookie = pair;
    }
    const text = await response.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    return { status: response.status, json, text };
  }
  return { call };
}

async function register(client, email) {
  return client.call('/api/auth/register', {
    method: 'POST',
    body: { name: 'Eleve Paiement', email, password: 'MotDePasse123!' },
  });
}

async function postWebhook(base, event, { secret = SECRET, header } = {}) {
  const payload = JSON.stringify(event);
  const signature = header === undefined ? signPayload({ payload, secret }) : header;
  const response = await fetch(`${base}/api/billing/webhook`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(signature ? { 'stripe-signature': signature } : {}),
    },
    body: payload,
  });
  const text = await response.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  return { status: response.status, json };
}

const periodEnd = Math.floor(Date.now() / 1000) + 30 * 24 * 3600;

function checkoutCompleted(userId, sessionId = 'cs_test_paid', paymentStatus = 'paid') {
  return {
    id: `evt_${sessionId}`,
    type: 'checkout.session.completed',
    data: {
      object: {
        id: sessionId,
        object: 'checkout.session',
        payment_status: paymentStatus,
        customer: 'cus_test_1',
        subscription: 'sub_test_1',
        client_reference_id: String(userId),
        metadata: { userId: String(userId), plan: 'monthly' },
      },
    },
  };
}

function subscriptionUpdated(userId) {
  return {
    id: `evt_period_${userId}`,
    type: 'customer.subscription.updated',
    data: {
      object: {
        id: 'sub_test_1',
        object: 'subscription',
        status: 'active',
        customer: 'cus_test_1',
        current_period_end: periodEnd,
        cancel_at_period_end: false,
        metadata: { userId: String(userId), plan: 'monthly' },
      },
    },
  };
}

function invoiceFailed(userId) {
  return {
    id: `evt_failed_${userId}`,
    type: 'invoice.payment_failed',
    data: {
      object: {
        id: 'in_test_1',
        object: 'invoice',
        customer: 'cus_test_1',
        subscription: 'sub_test_1',
        period_end: periodEnd,
        subscription_details: { metadata: { userId: String(userId), plan: 'monthly' } },
      },
    },
  };
}

function subscriptionDeleted(userId) {
  return {
    id: `evt_canceled_${userId}`,
    type: 'customer.subscription.deleted',
    data: {
      object: {
        id: 'sub_test_1',
        object: 'subscription',
        status: 'canceled',
        customer: 'cus_test_1',
        current_period_end: periodEnd,
        metadata: { userId: String(userId), plan: 'monthly' },
      },
    },
  };
}

/* ------------------------------------- 3. parcours complet avec clés test */

const enabled = await startServer({
  port: 3422,
  env: { STRIPE_SECRET_KEY: 'sk_test_nox', STRIPE_WEBHOOK_SECRET: SECRET, STRIPE_PUBLISHABLE_KEY: 'pk_test_nox' },
});

try {
  const client = makeClient(enabled.base);

  const status = await client.call('/api/billing/status');
  check(
    'statut : prestataire Stripe en mode test',
    status.json?.provider === 'stripe' && status.json?.mode === 'test' && status.json?.enabled === true,
    JSON.stringify(status.json?.reason),
  );
  check(
    'statut : page hébergée, aucune donnée carte stockée',
    status.json?.hostedCheckout === true && status.json?.cardDataStored === false,
  );
  check(
    'statut : moyens de paiement proposés par le prestataire',
    Array.isArray(status.json?.paymentMethods) && status.json.paymentMethods.includes('Carte bancaire'),
  );
  check(
    'statut : prix réellement envoyé au prestataire',
    status.json?.plans?.some((plan) => plan.id === 'monthly' && plan.price === '9,90 €'),
    JSON.stringify(status.json?.plans?.map((plan) => plan.price)),
  );

  const created = await register(client, `pay-${Date.now()}@nox.test`);
  check('inscription de test', created.status === 201, `status ${created.status}`);
  const userId = created.json?.user?.id;

  const fresh = await client.call('/api/auth/me');
  check('compte neuf : pas Premium', fresh.json?.user?.plan === 'free');

  const unsigned = await postWebhook(enabled.base, checkoutCompleted(userId), { header: '' });
  check(
    'webhook non signé rejeté (400)',
    unsigned.status === 400 && unsigned.json?.error === 'signature_invalide',
    `status ${unsigned.status}`,
  );

  const forged = await postWebhook(enabled.base, checkoutCompleted(userId), { secret: 'whsec_faux' });
  check('webhook mal signé rejeté (400)', forged.status === 400, `status ${forged.status}`);

  const afterForged = await client.call('/api/auth/me');
  check('aucune activation après webhook invalide', afterForged.json?.user?.plan === 'free');

  const unpaid = await postWebhook(enabled.base, checkoutCompleted(userId, 'cs_test_unpaid', 'unpaid'));
  check('session non payée : aucun Premium', unpaid.json?.outcome === 'paiement_non_confirme', JSON.stringify(unpaid.json));
  const afterUnpaid = await client.call('/api/auth/me');
  check('compte toujours gratuit après session non payée', afterUnpaid.json?.user?.plan === 'free');

  const paid = await postWebhook(enabled.base, checkoutCompleted(userId, 'cs_test_ok'));
  check(
    'paiement confirmé : Premium activé',
    paid.status === 200 && paid.json?.outcome === 'premium_active',
    JSON.stringify(paid.json),
  );
  const premiumUser = await client.call('/api/auth/me');
  check('compte Premium après confirmation du prestataire', premiumUser.json?.user?.plan === 'premium');

  const activeStatus = await client.call('/api/billing/status');
  check(
    'abonnement actif et renouvelable',
    activeStatus.json?.membership?.status === 'active' && activeStatus.json?.membership?.renewable === true,
    JSON.stringify(activeStatus.json?.membership),
  );
  check('gestion d’abonnement accessible', activeStatus.json?.membership?.canManage === true);

  // La session Checkout ne porte pas la période : Stripe envoie ensuite
  // customer.subscription.updated avec la date de renouvellement réelle.
  const periodEvent = await postWebhook(enabled.base, subscriptionUpdated(userId));
  check(
    'renouvellement confirmé par le prestataire',
    periodEvent.status === 200 && periodEvent.json?.outcome === 'premium_actif',
    JSON.stringify(periodEvent.json),
  );
  const dated = await client.call('/api/billing/status');
  check(
    'date de renouvellement issue de Stripe',
    Boolean(dated.json?.membership?.currentPeriodEnd),
    JSON.stringify(dated.json?.membership),
  );

  const replay = await postWebhook(enabled.base, checkoutCompleted(userId, 'cs_test_ok'));
  check('rejeu du même événement ignoré (idempotence)', replay.status === 200 && replay.json?.duplicate === true);

  const refused = await postWebhook(enabled.base, invoiceFailed(userId));
  check('paiement refusé enregistré', refused.json?.outcome === 'paiement_refuse', JSON.stringify(refused.json));
  const afterRefused = await client.call('/api/auth/me');
  const refusedStatus = await client.call('/api/billing/status');
  check(
    'paiement refusé : Premium retiré et statut past_due',
    afterRefused.json?.user?.plan === 'free' && refusedStatus.json?.membership?.status === 'past_due',
    `${afterRefused.json?.user?.plan}/${refusedStatus.json?.membership?.status}`,
  );

  const canceled = await postWebhook(enabled.base, subscriptionDeleted(userId));
  check('annulation enregistrée', canceled.json?.outcome === 'abonnement_annule', JSON.stringify(canceled.json));
  const afterCancel = await client.call('/api/auth/me');
  check('annulation : accès Premium retiré', afterCancel.json?.user?.plan === 'free');

  const noCustomer = makeClient(enabled.base);
  await register(noCustomer, `portal-${Date.now()}@nox.test`);
  const portal = await noCustomer.call('/api/billing/portal', { method: 'POST' });
  check(
    'portail refusé sans abonnement Stripe (409)',
    portal.status === 409 && portal.json?.error === 'aucun_abonnement',
    `status ${portal.status}`,
  );
} finally {
  enabled.child.kill();
}

/* ------------------------------------------ 4. intégration non configurée */

const disabled = await startServer({
  port: 3423,
  env: { STRIPE_SECRET_KEY: '', STRIPE_WEBHOOK_SECRET: '', STRIPE_PUBLISHABLE_KEY: '' },
});

try {
  const client = makeClient(disabled.base);
  const status = await client.call('/api/billing/status');
  check(
    'sans clés : statut annonce le paiement non configuré',
    status.json?.enabled === false && status.json?.reason === 'non_configure' && Boolean(status.json?.reasonLabel),
    JSON.stringify(status.json),
  );

  await register(client, `off-${Date.now()}@nox.test`);
  const checkout = await client.call('/api/billing/checkout', { method: 'POST', body: { plan: 'monthly' } });
  check(
    'sans clés : aucune session de paiement créée (503)',
    checkout.status === 503 && checkout.json?.error === 'paiements_non_actives',
    `status ${checkout.status}`,
  );

  const webhook = await postWebhook(disabled.base, checkoutCompleted(1));
  check(
    'sans clés : webhook refusé (503)',
    webhook.status === 503 && webhook.json?.error === 'webhook_non_configure',
    `status ${webhook.status}`,
  );

  const me = await client.call('/api/auth/me');
  check('sans clés : Premium jamais accordé', me.json?.user?.plan === 'free');
} finally {
  disabled.child.kill();
}

console.log(`\n${passed} vérifications réussies, ${failures.length} échec(s).`);
if (failures.length) {
  for (const failure of failures) console.error(` - ${failure}`);
  process.exit(1);
}
