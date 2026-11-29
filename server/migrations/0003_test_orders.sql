-- Stripe TEST mode only. One checkout attempt per verified plan in this staging release.
-- A paid entitlement is never granted by a browser redirect.
CREATE TABLE IF NOT EXISTS plan_test_orders(
 id TEXT PRIMARY KEY,plan_id TEXT NOT NULL UNIQUE REFERENCES practice_plans(id) ON DELETE CASCADE,
 price_id TEXT NOT NULL,amount_cents INTEGER NOT NULL,currency TEXT NOT NULL,
 access_days INTEGER NOT NULL,session_id TEXT UNIQUE,payment_intent TEXT UNIQUE,
 state TEXT NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','paid','revoked')),
 created_at INTEGER NOT NULL,paid_at INTEGER
);
