-- Additive. Purchases from the /start payment link and free Mini Opening Plan requests.
-- A purchase is recorded only from a Stripe-signed webhook event, never from a browser redirect.
-- Stripe test mode only until BUY_LIVE is turned on (it is not, on any environment).
CREATE TABLE IF NOT EXISTS purchases(
 session_id TEXT PRIMARY KEY,
 livemode INTEGER NOT NULL DEFAULT 0 CHECK(livemode IN (0,1)),
 payment_intent TEXT UNIQUE,
 email TEXT NOT NULL COLLATE NOCASE,
 amount_cents INTEGER NOT NULL,
 currency TEXT NOT NULL,
 src TEXT, scenario TEXT, visits TEXT, device TEXT,
 state TEXT NOT NULL DEFAULT 'paid' CHECK(state IN ('paid','refunded','disputed')),
 paid_at INTEGER NOT NULL,
 access_until INTEGER NOT NULL,
 link_hash TEXT UNIQUE, link_expires_at INTEGER,
 buyer_hash TEXT UNIQUE,
 welcome_claimed_at INTEGER,
 plan_id TEXT REFERENCES practice_plans(id) ON DELETE SET NULL,
 ended_at INTEGER
);
CREATE INDEX IF NOT EXISTS purchases_by_email ON purchases(email,paid_at);

CREATE TABLE IF NOT EXISTS mini_plan_leads(
 id TEXT PRIMARY KEY,
 email TEXT NOT NULL COLLATE NOCASE,
 src TEXT, scenario TEXT, visits TEXT, device TEXT,
 tips_consent INTEGER NOT NULL DEFAULT 0 CHECK(tips_consent IN (0,1)),
 consent_at INTEGER,
 unsubscribe_hash TEXT UNIQUE,
 unsubscribed_at INTEGER,
 created_at INTEGER NOT NULL,
 sent_at INTEGER
);
CREATE INDEX IF NOT EXISTS leads_by_email ON mini_plan_leads(email,created_at);
