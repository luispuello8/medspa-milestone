-- Additive D1 migration. Existing links, entitlements and orders retain their plan ID.
CREATE TABLE users (id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL COLLATE NOCASE, created_at INTEGER NOT NULL DEFAULT(unixepoch()));
CREATE TABLE practices (id TEXT PRIMARY KEY REFERENCES practice_plans(id) ON DELETE CASCADE, license_role TEXT, state TEXT, target_launch_date TEXT, menu_status TEXT, engine_version TEXT, projected_revision INTEGER NOT NULL DEFAULT 0, schema_version INTEGER NOT NULL DEFAULT 1, metadata TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(metadata)), created_at INTEGER NOT NULL DEFAULT(unixepoch()), updated_at INTEGER NOT NULL DEFAULT(unixepoch()));
CREATE TABLE practice_members(practice_id TEXT NOT NULL REFERENCES practices(id) ON DELETE CASCADE, user_id TEXT NOT NULL REFERENCES users(id), role TEXT NOT NULL CHECK(role IN ('owner','collaborator','advisor')), created_at INTEGER NOT NULL DEFAULT(unixepoch()), PRIMARY KEY(practice_id,user_id));
CREATE INDEX memberships_by_user ON practice_members(user_id,practice_id);
ALTER TABLE plan_sessions ADD COLUMN user_id TEXT REFERENCES users(id);
ALTER TABLE practice_plans ADD COLUMN write_token TEXT;
CREATE TABLE audit_logs(id INTEGER PRIMARY KEY, practice_id TEXT NOT NULL REFERENCES practices(id), actor_id TEXT REFERENCES users(id), entity_type TEXT NOT NULL, entity_id TEXT NOT NULL, action TEXT NOT NULL, at INTEGER NOT NULL DEFAULT(unixepoch()));
CREATE TRIGGER audit_no_update BEFORE UPDATE ON audit_logs BEGIN SELECT RAISE(ABORT,'Audit entries are immutable'); END;
CREATE TRIGGER audit_no_delete BEFORE DELETE ON audit_logs BEGIN SELECT RAISE(ABORT,'Audit entries are immutable'); END;
CREATE TABLE practice_services(practice_id TEXT NOT NULL REFERENCES practices(id) ON DELETE CASCADE, service_id TEXT NOT NULL, intent TEXT, safety_status TEXT, schema_version INTEGER NOT NULL DEFAULT 1, metadata TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(metadata)), created_at INTEGER NOT NULL DEFAULT(unixepoch()), updated_at INTEGER NOT NULL DEFAULT(unixepoch()), PRIMARY KEY(practice_id,service_id));
CREATE TABLE menu_items(practice_id TEXT NOT NULL REFERENCES practices(id) ON DELETE CASCADE, item_id TEXT NOT NULL, price REAL, supply_cost REAL, kind TEXT, schema_version INTEGER NOT NULL DEFAULT 1, metadata TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(metadata)), created_at INTEGER NOT NULL DEFAULT(unixepoch()), updated_at INTEGER NOT NULL DEFAULT(unixepoch()), PRIMARY KEY(practice_id,item_id));
CREATE TABLE milestone_tasks(practice_id TEXT NOT NULL REFERENCES practices(id) ON DELETE CASCADE, task_id TEXT NOT NULL, category TEXT, status TEXT, assigned_week TEXT, due_date TEXT, calendar_synced INTEGER NOT NULL DEFAULT 0, schema_version INTEGER NOT NULL DEFAULT 1, metadata TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(metadata)), created_at INTEGER NOT NULL DEFAULT(unixepoch()), updated_at INTEGER NOT NULL DEFAULT(unixepoch()), PRIMARY KEY(practice_id,task_id));
CREATE TABLE ledger_items(practice_id TEXT NOT NULL REFERENCES practices(id) ON DELETE CASCADE, expense_id TEXT NOT NULL, bucket TEXT NOT NULL CHECK(bucket IN ('to_open','monthly')), category TEXT, provenance TEXT, amount REAL, source_label TEXT, checked_date TEXT, schema_version INTEGER NOT NULL DEFAULT 1, metadata TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(metadata)), created_at INTEGER NOT NULL DEFAULT(unixepoch()), updated_at INTEGER NOT NULL DEFAULT(unixepoch()), PRIMARY KEY(practice_id,expense_id));
CREATE TABLE receipts(practice_id TEXT NOT NULL REFERENCES practices(id) ON DELETE CASCADE, receipt_id TEXT NOT NULL, expense_id TEXT NOT NULL, amount REAL NOT NULL, paid_on TEXT, schema_version INTEGER NOT NULL DEFAULT 1, metadata TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(metadata)), created_at INTEGER NOT NULL DEFAULT(unixepoch()), updated_at INTEGER NOT NULL DEFAULT(unixepoch()), PRIMARY KEY(practice_id,receipt_id));
CREATE TABLE service_safety(practice_id TEXT NOT NULL REFERENCES practices(id) ON DELETE CASCADE, record_id TEXT NOT NULL, status TEXT, schema_version INTEGER NOT NULL DEFAULT 1, metadata TEXT NOT NULL DEFAULT '{}' CHECK(json_valid(metadata)), created_at INTEGER NOT NULL DEFAULT(unixepoch()), updated_at INTEGER NOT NULL DEFAULT(unixepoch()), PRIMARY KEY(practice_id,record_id));
INSERT INTO users(id,email) SELECT lower(hex(randomblob(16))),email FROM practice_plans GROUP BY email COLLATE NOCASE;
INSERT INTO practices(id) SELECT id FROM practice_plans;
INSERT INTO practice_members(practice_id,user_id,role) SELECT p.id,u.id,'owner' FROM practice_plans p JOIN users u ON u.email=p.email;
UPDATE plan_sessions SET user_id=(SELECT m.user_id FROM practice_members m WHERE m.practice_id=plan_sessions.plan_id AND role='owner');
CREATE TRIGGER create_practice AFTER INSERT ON practice_plans BEGIN
 INSERT OR IGNORE INTO users(id,email) VALUES(lower(hex(randomblob(16))),NEW.email);
 INSERT INTO practices(id) VALUES(NEW.id);
 INSERT INTO practice_members(practice_id,user_id,role) SELECT NEW.id,id,'owner' FROM users WHERE email=NEW.email;
END;
CREATE TRIGGER owner_link_session AFTER INSERT ON plan_sessions WHEN NEW.user_id IS NULL BEGIN
 UPDATE plan_sessions SET user_id=(SELECT u.id FROM users u JOIN practice_plans p ON p.email=u.email WHERE p.id=NEW.plan_id) WHERE token_hash=NEW.token_hash;
END;
