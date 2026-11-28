-- Entitlements belong to a verified plan, not client/browser state.
-- This migration is for staging; no live purchase or automatic entitlement grant.
CREATE TABLE IF NOT EXISTS plan_entitlements(
 plan_id TEXT PRIMARY KEY REFERENCES practice_plans(id) ON DELETE CASCADE,
 source TEXT NOT NULL CHECK(source IN ('staging-test')),
 active_until INTEGER NOT NULL,
 revoked_at INTEGER,
 created_at INTEGER NOT NULL
);
