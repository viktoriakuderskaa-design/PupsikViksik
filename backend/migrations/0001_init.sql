CREATE TABLE vacancies (
  id TEXT PRIMARY KEY,              -- source:externalId
  source TEXT NOT NULL,
  url TEXT NOT NULL,
  title TEXT NOT NULL,
  company TEXT,
  location TEXT,
  remote INTEGER DEFAULT 0,
  salary TEXT,
  description TEXT,
  published_at TEXT,
  collected_at TEXT NOT NULL DEFAULT (datetime('now')),
  score INTEGER NOT NULL DEFAULT 0,
  tier TEXT,                        -- 'A' | 'B' | NULL (below threshold)
  reasons TEXT,                     -- JSON array of match reasons
  agency_flag TEXT DEFAULT 'unknown', -- ok | ask | against | unknown
  status TEXT NOT NULL DEFAULT 'new' -- new | applied | recruiter | tech | offer | rejected | hidden
);
CREATE INDEX idx_vac_score ON vacancies(score DESC);
CREATE INDEX idx_vac_status ON vacancies(status);

CREATE TABLE applications (
  vacancy_id TEXT PRIMARY KEY REFERENCES vacancies(id),
  applied_at TEXT,
  next_step TEXT,
  note TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE drafts (
  vacancy_id TEXT NOT NULL REFERENCES vacancies(id),
  kind TEXT NOT NULL,               -- cover_letter | cv_en | cv_pl | form_answers | interview_prep
  body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (vacancy_id, kind)
);

CREATE TABLE networking (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  company TEXT,
  profile_url TEXT,
  sent_on TEXT,                     -- date the request was sent (manual, never automated)
  status TEXT DEFAULT 'todo'
);

CREATE TABLE runs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  started_at TEXT NOT NULL DEFAULT (datetime('now')),
  source TEXT,
  found INTEGER DEFAULT 0,
  added INTEGER DEFAULT 0,
  error TEXT
);
