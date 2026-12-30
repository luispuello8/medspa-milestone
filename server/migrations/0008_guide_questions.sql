-- Additive. Questions readers ask at the end of a guide (Build 351). Luis approved this saved list on 2026-12-30.
-- A question counts only after the reader taps the link in their own inbox (status confirmed). It shows on a
-- guide only when Luis has answered it (status published). The email is never shown on a page.
-- list_consent: the reader ticked "Add me to The Future Founders Club". It counts from consent_at (the confirm tap).
-- Tokens are stored hashed. A question that is never confirmed is deleted after 7 days.
CREATE TABLE IF NOT EXISTS guide_questions(
 id TEXT PRIMARY KEY,
 slug TEXT NOT NULL,
 name TEXT NOT NULL,
 email TEXT NOT NULL COLLATE NOCASE,
 question TEXT NOT NULL,
 answer TEXT,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','confirmed','published','hidden')),
 list_consent INTEGER NOT NULL DEFAULT 0 CHECK(list_consent IN (0,1)),
 consent_at INTEGER,
 confirm_hash TEXT UNIQUE,
 review_hash TEXT UNIQUE,
 unsubscribe_hash TEXT UNIQUE,
 unsubscribed_at INTEGER,
 src TEXT,
 created_at INTEGER NOT NULL,
 confirmed_at INTEGER,
 answered_at INTEGER,
 answer_sent_at INTEGER
);
CREATE INDEX IF NOT EXISTS guide_questions_by_slug ON guide_questions(slug,status,answered_at);
CREATE INDEX IF NOT EXISTS guide_questions_by_email ON guide_questions(email,created_at);
