-- Key/value settings, e.g. base CV texts (base_cv_en, base_cv_pl) and standard form answers.
CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
