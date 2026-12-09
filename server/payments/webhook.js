import crypto from 'node:crypto';

/**
 * Vérification de la signature des webhooks Stripe.
 * Format d'en-tête : `t=<timestamp>,v1=<hmac>[,v1=<hmac>…]`
 * Signature attendue : HMAC-SHA256(secret, `${t}.${payload brut}`)
 */

export const SIGNATURE_TOLERANCE_SECONDS = 300;

function parseHeader(header) {
  const parts = String(header || '').split(',');
  let timestamp = null;
  const signatures = [];
  for (const part of parts) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    const key = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (key === 't') timestamp = value;
    else if (key === 'v1' && value) signatures.push(value);
  }
  return { timestamp, signatures };
}

export function verifyStripeSignature({
  payload,
  header,
  secret,
  toleranceSeconds = SIGNATURE_TOLERANCE_SECONDS,
  now = Date.now(),
} = {}) {
  if (!secret) return { ok: false, reason: 'secret_absent' };
  if (!header) return { ok: false, reason: 'signature_absente' };

  const { timestamp, signatures } = parseHeader(header);
  if (!timestamp || !signatures.length) return { ok: false, reason: 'signature_malformee' };

  const seconds = Number(timestamp);
  if (!Number.isFinite(seconds)) return { ok: false, reason: 'signature_malformee' };
  if (toleranceSeconds > 0 && Math.abs(now / 1000 - seconds) > toleranceSeconds) {
    return { ok: false, reason: 'horodatage_expire' };
  }

  const raw = typeof payload === 'string' ? payload : Buffer.from(payload || '').toString('utf8');
  const expected = crypto.createHmac('sha256', secret).update(`${timestamp}.${raw}`).digest('hex');
  const expectedBuffer = Buffer.from(expected, 'utf8');

  let matched = false;
  for (const candidate of signatures) {
    const candidateBuffer = Buffer.from(candidate, 'utf8');
    if (candidateBuffer.length !== expectedBuffer.length) continue;
    if (crypto.timingSafeEqual(candidateBuffer, expectedBuffer)) matched = true;
  }

  return matched ? { ok: true, reason: null } : { ok: false, reason: 'signature_invalide' };
}

/** Signature utilisée par les tests et par la documentation d'intégration. */
export function signPayload({ payload, secret, timestamp = Math.floor(Date.now() / 1000) }) {
  const signature = crypto
    .createHmac('sha256', secret)
    .update(`${timestamp}.${typeof payload === 'string' ? payload : JSON.stringify(payload)}`)
    .digest('hex');
  return `t=${timestamp},v1=${signature}`;
}

export function parseEvent(raw) {
  try {
    const text = typeof raw === 'string' ? raw : Buffer.from(raw || '').toString('utf8');
    const event = JSON.parse(text);
    if (!event || typeof event !== 'object' || !event.type || !event.id) return null;
    return event;
  } catch {
    return null;
  }
}
