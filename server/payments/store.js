import { db } from '../db.js';

/* ------------------------------------------------------------------- schéma */

db.exec(`
CREATE TABLE IF NOT EXISTS memberships (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL DEFAULT 'stripe',
  status TEXT NOT NULL DEFAULT 'none',
  plan TEXT,
  price_label TEXT,
  stripe_customer_id TEXT,
  stripe_subscription_id TEXT,
  current_period_end TEXT,
  cancel_at_period_end INTEGER NOT NULL DEFAULT 0,
  last_event TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_memberships_customer ON memberships(stripe_customer_id);
CREATE INDEX IF NOT EXISTS idx_memberships_subscription ON memberships(stripe_subscription_id);

CREATE TABLE IF NOT EXISTS billing_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  stripe_event_id TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL,
  user_id INTEGER,
  outcome TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS billing_checkouts (
  session_id TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'created',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_billing_checkouts_user ON billing_checkouts(user_id, created_at);
`);

export const ACTIVE_STATUSES = new Set(['active', 'trialing']);

/* --------------------------------------------------------------- événements */

/**
 * Enregistre un événement Stripe de façon idempotente.
 * @returns {boolean} true si l'événement est nouveau, false s'il a déjà été traité.
 */
export function recordEvent({ eventId, type, userId = null, outcome = 'recu' }) {
  const info = db
    .prepare(
      `INSERT OR IGNORE INTO billing_events (stripe_event_id, type, user_id, outcome)
       VALUES (?, ?, ?, ?)`,
    )
    .run(String(eventId), String(type), userId ?? null, String(outcome));
  return info.changes === 1;
}

export function hasEvent(eventId) {
  return Boolean(db.prepare('SELECT 1 FROM billing_events WHERE stripe_event_id = ?').get(String(eventId)));
}

export function recentEvents(limit = 20) {
  return db
    .prepare('SELECT stripe_event_id, type, outcome, created_at FROM billing_events ORDER BY id DESC LIMIT ?')
    .all(limit);
}

/* -------------------------------------------------------------- abonnements */

function toIso(value) {
  if (!value) return null;
  if (typeof value === 'number') return new Date(value * 1000).toISOString();
  const parsed = Date.parse(String(value));
  return Number.isFinite(parsed) ? new Date(parsed).toISOString() : null;
}

export function isActive(membership, now = Date.now()) {
  if (!membership) return false;
  if (!ACTIVE_STATUSES.has(membership.status)) return false;
  if (!membership.current_period_end) return true;
  const end = Date.parse(membership.current_period_end);
  return !Number.isFinite(end) || end > now;
}

/** Applique l'état d'abonnement confirmé par le prestataire. */
export function saveMembership({
  userId,
  status,
  plan = null,
  priceLabel = null,
  customerId = null,
  subscriptionId = null,
  currentPeriodEnd = null,
  cancelAtPeriodEnd = false,
  eventType = null,
}) {
  const existing = db.prepare('SELECT * FROM memberships WHERE user_id = ?').get(userId);
  const periodEnd = toIso(currentPeriodEnd) || existing?.current_period_end || null;
  const row = {
    userId,
    status,
    plan: plan || existing?.plan || null,
    priceLabel: priceLabel || existing?.price_label || null,
    customerId: customerId || existing?.stripe_customer_id || null,
    subscriptionId: subscriptionId || existing?.stripe_subscription_id || null,
    periodEnd,
    cancelAtPeriodEnd: cancelAtPeriodEnd ? 1 : 0,
    eventType,
  };

  db.prepare(
    `INSERT INTO memberships
       (user_id, provider, status, plan, price_label, stripe_customer_id, stripe_subscription_id,
        current_period_end, cancel_at_period_end, last_event, updated_at)
     VALUES (@userId, 'stripe', @status, @plan, @priceLabel, @customerId, @subscriptionId,
             @periodEnd, @cancelAtPeriodEnd, @eventType, datetime('now'))
     ON CONFLICT(user_id) DO UPDATE SET
       status = excluded.status,
       plan = COALESCE(excluded.plan, memberships.plan),
       price_label = COALESCE(excluded.price_label, memberships.price_label),
       stripe_customer_id = COALESCE(excluded.stripe_customer_id, memberships.stripe_customer_id),
       stripe_subscription_id = COALESCE(excluded.stripe_subscription_id, memberships.stripe_subscription_id),
       current_period_end = COALESCE(excluded.current_period_end, memberships.current_period_end),
       cancel_at_period_end = excluded.cancel_at_period_end,
       last_event = excluded.last_event,
       updated_at = datetime('now')`,
  ).run(row);

  syncUserPlan(userId);
  return db.prepare('SELECT * FROM memberships WHERE user_id = ?').get(userId);
}

export function setUserPlan(userId, plan) {
  db.prepare('UPDATE users SET plan = ? WHERE id = ?').run(plan, userId);
}

/** Le plan du compte découle toujours de l'état d'abonnement vérifié. */
export function syncUserPlan(userId, now = Date.now()) {
  const membership = db.prepare('SELECT * FROM memberships WHERE user_id = ?').get(userId);
  if (!membership) {
    setUserPlan(userId, 'free');
    return 'free';
  }
  if (ACTIVE_STATUSES.has(membership.status) && membership.current_period_end) {
    const end = Date.parse(membership.current_period_end);
    if (Number.isFinite(end) && end <= now) {
      db.prepare("UPDATE memberships SET status = 'expired', updated_at = datetime('now') WHERE user_id = ?").run(userId);
      setUserPlan(userId, 'free');
      return 'free';
    }
  }
  const active = isActive(membership, now);
  setUserPlan(userId, active ? 'premium' : 'free');
  return active ? 'premium' : 'free';
}

export function getMembership(userId, now = Date.now()) {
  if (!userId) return null;
  const membership = db.prepare('SELECT * FROM memberships WHERE user_id = ?').get(userId);
  if (!membership) return null;
  if (ACTIVE_STATUSES.has(membership.status) && membership.current_period_end) {
    const end = Date.parse(membership.current_period_end);
    if (Number.isFinite(end) && end <= now) {
      db.prepare("UPDATE memberships SET status = 'expired', updated_at = datetime('now') WHERE user_id = ?").run(userId);
      setUserPlan(userId, 'free');
      return db.prepare('SELECT * FROM memberships WHERE user_id = ?').get(userId);
    }
  }
  return membership;
}

/** Représentation publique : aucune donnée sensible, aucun identifiant Stripe complet. */
export function publicMembership(membership) {
  if (!membership) {
    return {
      status: 'none',
      plan: null,
      priceLabel: null,
      currentPeriodEnd: null,
      cancelAtPeriodEnd: false,
      active: false,
      renewable: false,
      canManage: false,
    };
  }
  const active = isActive(membership);
  return {
    status: membership.status,
    plan: membership.plan,
    priceLabel: membership.price_label,
    currentPeriodEnd: membership.current_period_end,
    cancelAtPeriodEnd: Boolean(membership.cancel_at_period_end),
    active,
    renewable: active && Boolean(membership.stripe_subscription_id),
    canManage: Boolean(membership.stripe_customer_id) && membership.status !== 'none',
    lastEvent: membership.last_event,
  };
}

/* ------------------------------------------------------------- checkouts */

export function saveCheckout({ sessionId, userId, plan }) {
  db.prepare(
    `INSERT INTO billing_checkouts (session_id, user_id, plan, status)
     VALUES (?, ?, ?, 'created')
     ON CONFLICT(session_id) DO NOTHING`,
  ).run(String(sessionId), userId, String(plan));
}

export function updateCheckoutStatus(sessionId, status) {
  if (!sessionId) return;
  db.prepare('UPDATE billing_checkouts SET status = ? WHERE session_id = ?').run(String(status), String(sessionId));
}

export function getCheckout(sessionId) {
  return db.prepare('SELECT * FROM billing_checkouts WHERE session_id = ?').get(String(sessionId));
}
