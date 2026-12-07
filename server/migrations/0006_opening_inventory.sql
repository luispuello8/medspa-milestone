CREATE TABLE inventory_items (
  practice_id TEXT NOT NULL REFERENCES practices(id) ON DELETE CASCADE,
  item_id TEXT NOT NULL, source_ref_id TEXT NOT NULL, item_group TEXT NOT NULL, where_status TEXT NOT NULL,
  owned INTEGER NOT NULL DEFAULT 0, confirmed_price REAL, est_price REAL, expiry_ym TEXT,
  quantity INTEGER, due_on TEXT, suite_id TEXT, updated_at INTEGER NOT NULL DEFAULT(unixepoch()),
  PRIMARY KEY(practice_id,item_id), UNIQUE(practice_id,source_ref_id)
);

ALTER TABLE ledger_items ADD COLUMN source_kind TEXT;
ALTER TABLE ledger_items ADD COLUMN source_entity_id TEXT;
CREATE UNIQUE INDEX ledger_inventory_source ON ledger_items(practice_id,source_entity_id) WHERE source_kind='inventory_item';
