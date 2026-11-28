CREATE TABLE IF NOT EXISTS practice_plans(id TEXT PRIMARY KEY,email TEXT NOT NULL,snapshot TEXT NOT NULL,revision INTEGER NOT NULL DEFAULT 1,verified_at INTEGER,created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS plans_by_email ON practice_plans(email,updated_at);
CREATE TABLE IF NOT EXISTS plan_links(token_hash TEXT PRIMARY KEY,plan_id TEXT NOT NULL REFERENCES practice_plans(id) ON DELETE CASCADE,expires_at INTEGER NOT NULL,used_at INTEGER);
CREATE TABLE IF NOT EXISTS plan_sessions(token_hash TEXT PRIMARY KEY,plan_id TEXT NOT NULL REFERENCES practice_plans(id) ON DELETE CASCADE,expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS plan_rate_limits(key TEXT PRIMARY KEY,count INTEGER NOT NULL,expires_at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS plan_link_expiry ON plan_links(expires_at);
CREATE INDEX IF NOT EXISTS plan_session_expiry ON plan_sessions(expires_at);
