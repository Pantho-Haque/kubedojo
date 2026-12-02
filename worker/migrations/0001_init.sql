-- Accounts and synced progress live in D1. D1 enforces foreign keys by default.

CREATE TABLE users (
  id            TEXT PRIMARY KEY,               -- 'u_' + random
  google_sub    TEXT NOT NULL UNIQUE,
  email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name          TEXT,
  avatar_url    TEXT,
  created_at    INTEGER NOT NULL,
  last_login_at INTEGER,
  deleted_at    INTEGER                         -- soft delete
);

-- Separate per-user progress table for KubeDojo (Academy, guides/blog, Go, playground).
CREATE TABLE user_progress (
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  scope      TEXT NOT NULL CHECK (scope IN ('academy', 'blog', 'go', 'playground')),
  data       TEXT NOT NULL CHECK (json_valid(data)),
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, scope)
) WITHOUT ROWID;

CREATE TABLE audit_log (
  id     INTEGER PRIMARY KEY,
  at     INTEGER NOT NULL,
  actor  TEXT REFERENCES users(id) ON DELETE SET NULL,   -- NULL = system/admin
  action TEXT NOT NULL,
  detail TEXT CHECK (detail IS NULL OR json_valid(detail))
);
CREATE INDEX audit_by_time ON audit_log(at);
