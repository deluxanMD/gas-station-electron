// Append only: a migration that has shipped is never edited. The database's `user_version` is the number applied.
export const MIGRATIONS: readonly string[] = [
  `
  CREATE TABLE outbox (
    id              TEXT    PRIMARY KEY,
    user_id         INTEGER NOT NULL,
    shift_client_id TEXT,
    entity          TEXT    NOT NULL,
    method          TEXT    NOT NULL CHECK (method IN ('POST', 'PUT', 'PATCH', 'DELETE')),
    path            TEXT    NOT NULL,
    payload         TEXT    NOT NULL,
    status          TEXT    NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending', 'sending', 'synced', 'failed', 'needs_attention')),
    attempts        INTEGER NOT NULL DEFAULT 0,
    next_attempt_at TEXT    NOT NULL,
    last_error      TEXT,
    created_at      TEXT    NOT NULL,
    updated_at      TEXT    NOT NULL
  ) STRICT;

  CREATE INDEX outbox_due ON outbox (status, next_attempt_at);
  CREATE INDEX outbox_shift ON outbox (shift_client_id, created_at);
  `,
  `
  -- Encrypted with the OS keychain (safeStorage) before it is written.
  CREATE TABLE session (
    user_id       INTEGER PRIMARY KEY,
    access_token  BLOB    NOT NULL,
    refresh_token BLOB    NOT NULL,
    updated_at    TEXT    NOT NULL
  ) STRICT;

  -- The server id a shift got once its start was synced, for writes that address the shift by id.
  CREATE TABLE shift_map (
    client_id TEXT    PRIMARY KEY,
    server_id INTEGER NOT NULL
  ) STRICT;
  `,
  `
  -- A shift as this device knows it. The server id lives in shift_map once the start has been confirmed.
  CREATE TABLE local_shift (
    client_id  TEXT    PRIMARY KEY,
    user_id    INTEGER NOT NULL,
    start_time TEXT    NOT NULL,
    end_time   TEXT,
    created_at TEXT    NOT NULL
  ) STRICT;

  CREATE INDEX local_shift_user ON local_shift (user_id, start_time);
  -- One open shift per user on this device.
  CREATE UNIQUE INDEX local_shift_one_open ON local_shift (user_id) WHERE end_time IS NULL;
  `,
  `
  -- What lets a user who signed in here before sign in again with no server. Only a salted scrypt hash of the
  -- password is kept, sealed with the OS keychain; the password itself is never stored.
  CREATE TABLE credential (
    user_id         TEXT    PRIMARY KEY,
    db_user_id      INTEGER NOT NULL UNIQUE,
    role            TEXT,
    verifier        BLOB    NOT NULL,
    last_online_at  TEXT    NOT NULL,
    failed_attempts INTEGER NOT NULL DEFAULT 0,
    locked_until    TEXT
  ) STRICT;
  `,
  `
  -- The last answer the server gave for a read, so the screen can show it when the server cannot be reached.
  CREATE TABLE cache (
    key        TEXT PRIMARY KEY,
    value      TEXT NOT NULL,
    fetched_at TEXT NOT NULL
  ) STRICT;
  `,
  `
  -- Who the shift belongs to, for the review lists: this device may be the only place that knows the shift yet.
  ALTER TABLE local_shift ADD COLUMN user_name TEXT;
  ALTER TABLE local_shift ADD COLUMN role TEXT;
  `,
  `
  -- Which till and slot of the day a shift covers, and the business date it belongs to. Null on shifts made before
  -- tills existed. A till has one shift per slot and date on this device, as it does on the server.
  ALTER TABLE local_shift ADD COLUMN till_number INTEGER;
  ALTER TABLE local_shift ADD COLUMN slot_number INTEGER;
  ALTER TABLE local_shift ADD COLUMN business_date TEXT;

  CREATE UNIQUE INDEX local_shift_till_slot_day
    ON local_shift (business_date, slot_number, till_number) WHERE till_number IS NOT NULL;
  `,
  `
  -- Settings of this computer, such as which till it is.
  CREATE TABLE device_setting (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL
  ) STRICT;
  `,
];
