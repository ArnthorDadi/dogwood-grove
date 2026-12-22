-- Dogwood Grove: the initial schema. Exactly six tables (FRD §7, NFR-027).
-- Plain SQL, applied by wrangler. Never edit an applied migration and never
-- drop a table (G2): change the schema with a new numbered file.

-- The habit log. Owner token only. Never serialised into a viewer response.
CREATE TABLE checkins (
  habit_id   TEXT NOT NULL,
  day        TEXT NOT NULL,    -- 'YYYY-MM-DD' in the owner's timezone (R-24)
  created_at INTEGER NOT NULL, -- epoch ms, set by the server (FR-037)
  PRIMARY KEY (habit_id, day)  -- the idempotency guarantee (FR-023, FR-024; R-03)
);

-- The habit-to-family mapping. Server side only; never joined by the
-- projection and never sent to a viewer (FR-012, R-19, D3).
CREATE TABLE habit_family (
  habit_id TEXT PRIMARY KEY,
  family   TEXT NOT NULL
);

-- The garden. The partner receives a projection of this table and only this.
-- It carries a family, never a habit id (FR-012).
CREATE TABLE plants (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  plot_id    TEXT NOT NULL,              -- plot.01 to plot.12 (R-07)
  family     TEXT NOT NULL,
  variety    TEXT NOT NULL,
  planted_on TEXT NOT NULL,              -- 'YYYY-MM-DD'
  growth     INTEGER NOT NULL DEFAULT 1, -- this plant's completed days, 1 to 7 (R-05)
  matured_on TEXT,                       -- NULL until growth reaches 7 (R-02)
  is_cross   INTEGER NOT NULL DEFAULT 0, -- 1 for a hybrid
  parent_a   INTEGER,                    -- plants.id, sorted so parent_a < parent_b
  parent_b   INTEGER
);

-- The garden render reads by plot; the cross invitation by family and maturity.
CREATE INDEX plants_by_plot ON plants (plot_id);
CREATE INDEX plants_by_family_matured ON plants (family, matured_on);
-- One hybrid per variety: a second identical cross is impossible (FR-019d).
CREATE UNIQUE INDEX plants_one_hybrid_per_variety ON plants (family, variety) WHERE is_cross = 1;

-- The partner's decorations. Deferred (D12, FR-084, FR-091): created so the
-- schema is stable when the feature returns, and written by nothing.
CREATE TABLE decorations (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  kind             TEXT NOT NULL,
  placed_at        TEXT NOT NULL,
  owner_token_hash TEXT NOT NULL
);

-- Access. One row per token, stored as a SHA-256 hash (FR-051). The KDF
-- parameters are recorded so a change of cost is a migration (R-21).
CREATE TABLE access (
  token_hash      TEXT PRIMARY KEY,
  role            TEXT NOT NULL,  -- 'owner' | 'viewer'
  kdf             TEXT,           -- NULL for random tokens
  kdf_salt        TEXT,
  kdf_iterations  INTEGER,
  kdf_memory_cost INTEGER,
  kdf_parallelism INTEGER,
  timezone        TEXT,           -- IANA zone, on the owner row only (R-24)
  revoked_at      INTEGER         -- NULL while live (R-20)
);

-- The partner's push subscription: at most one per viewer token (R-22).
-- The endpoint is a capability URL: never returned, never exported (FR-065).
CREATE TABLE push_subscriptions (
  viewer_token_hash TEXT PRIMARY KEY,
  endpoint          TEXT NOT NULL,
  p256dh            TEXT NOT NULL,
  auth              TEXT NOT NULL,
  created_at        INTEGER NOT NULL
);

-- The habit-to-family seed, one row per habit in
-- src/shared/definitions/habits.ts. tests/node/definitions.test.ts fails if
-- the two disagree.
INSERT INTO habit_family (habit_id, family) VALUES
  ('core.read', 'foxglove'),
  ('core.exercise', 'sunflower'),
  ('core.hydrate', 'bluebell'),
  ('core.cook', 'tomato'),
  ('core.house-task', 'marigold'),
  ('core.paint', 'iris'),
  ('bonus.tidy-up', 'perennial'),
  ('bonus.cook-something-new', 'perennial'),
  ('bonus.call-a-friend', 'perennial'),
  ('bonus.music-practice', 'perennial'),
  ('bonus.stretch', 'perennial'),
  ('bonus.journal', 'perennial');
