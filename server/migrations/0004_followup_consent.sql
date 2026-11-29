-- Staging marketing follow-up; no automatic sending without explicit test configuration.
ALTER TABLE plan_links ADD COLUMN target_view TEXT NOT NULL DEFAULT 'results';
CREATE TABLE IF NOT EXISTS plan_followup_consent(
 email TEXT PRIMARY KEY,plan_id TEXT NOT NULL REFERENCES practice_plans(id) ON DELETE CASCADE,
 unsubscribe_token TEXT NOT NULL UNIQUE,consent_at INTEGER NOT NULL,unsubscribed_at INTEGER
);
CREATE TABLE IF NOT EXISTS plan_followup_attempts(
 email TEXT NOT NULL,day INTEGER NOT NULL CHECK(day IN (2,4,7)),
 state TEXT NOT NULL CHECK(state IN ('claimed','sent','suppressed','uncertain')),
 attempted_at INTEGER NOT NULL,completed_at INTEGER,provider_id TEXT,
 PRIMARY KEY(email,day)
);
