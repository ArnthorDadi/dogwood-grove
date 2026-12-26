-- The economy loop (FRD §7): six new tables, twelve in all (NFR-027), and
-- `plants` in its new shape. Nothing is dropped but indexes and columns whose
-- data has been carried over first (G2).

-- 1. `plants`: one kind id for the family and variety pair, liters for days.
DROP INDEX plants_by_plot;
DROP INDEX plants_by_family_matured;
DROP INDEX plants_one_hybrid_per_variety;
DROP INDEX plants_by_family_line;

ALTER TABLE plants RENAME COLUMN variety TO kind;
UPDATE plants SET kind = family || '-' || kind;
ALTER TABLE plants DROP COLUMN family;

ALTER TABLE plants ADD COLUMN water INTEGER NOT NULL DEFAULT 0; -- liters it has had; never lowered (R-04)
UPDATE plants SET water = growth;
ALTER TABLE plants DROP COLUMN growth;

ALTER TABLE plants ADD COLUMN watered_on TEXT;            -- the last day it took a liter; one a day (R-05)
ALTER TABLE plants RENAME COLUMN matured_on TO bloomed_on; -- set with its last liter, never cleared (R-02)
ALTER TABLE plants ADD COLUMN gathered_on TEXT;           -- set when gathered; the plot is then free (R-17)

-- Crosses never shipped, so these three hold no data.
ALTER TABLE plants DROP COLUMN is_cross;
ALTER TABLE plants DROP COLUMN parent_a;
ALTER TABLE plants DROP COLUMN parent_b;

-- A garden from before the economy had a plant per habit and every plot open.
-- Its plants keep their rows, and the ones that bloomed stay in the collection,
-- but they no longer stand in a plot: plots now open one at a time (R-16).
UPDATE plants SET gathered_on = COALESCE(bloomed_on, planted_on);

-- One plant standing in a plot at a time (FR-009).
CREATE UNIQUE INDEX plants_standing ON plants (plot_id) WHERE gathered_on IS NULL;
-- The collection and the seasons something bloomed in, by index seeks alone, so
-- reading them costs the same in year ten as on day one (NFR-019).
CREATE INDEX plants_bloomed_kind ON plants (kind) WHERE bloomed_on IS NOT NULL;
CREATE INDEX plants_bloomed_on ON plants (bloomed_on) WHERE bloomed_on IS NOT NULL;

-- 2. How the yard looks beyond its plants. One row. With `plants`, the only
-- table the partner's projection is built from (R-19).
CREATE TABLE yard (
  id          INTEGER PRIMARY KEY CHECK (id = 1),
  plots_open  INTEGER NOT NULL DEFAULT 0,   -- 0 to 12, never lowered (R-16)
  roof_house  TEXT NOT NULL DEFAULT 'clay', -- a colour id (R-35)
  roof_garden TEXT NOT NULL DEFAULT 'teal',
  vase        TEXT NOT NULL DEFAULT ''      -- the last bouquet: three kind ids, comma-separated (R-34)
);

-- 3. Her balances and the rest of the owner-only game state. One row.
CREATE TABLE purse (
  id         INTEGER PRIMARY KEY CHECK (id = 1),
  started_on TEXT NOT NULL,                              -- the garden's first day (R-15)
  water      INTEGER NOT NULL DEFAULT 1 CHECK (water >= 0),
  coins      INTEGER NOT NULL DEFAULT 0 CHECK (coins >= 0),
  hearts     INTEGER NOT NULL DEFAULT 0 CHECK (hearts >= 0),
  gift_coins INTEGER NOT NULL DEFAULT 0,                 -- 1 once his coins are given (R-36)
  gift_seed  INTEGER NOT NULL DEFAULT 0,                 -- 1 once his seed is given
  wish       TEXT,                                       -- three kind ids, comma-separated, or NULL (R-34)
  bouquets   INTEGER NOT NULL DEFAULT 0,                 -- given so far; decides only what he asks for next
  bouquet_on TEXT                                        -- the day of the last bouquet
);

-- 4. The bag: seeds and gathered flowers.
CREATE TABLE stock (
  item  TEXT NOT NULL, -- 'seed' | 'flower'
  kind  TEXT NOT NULL, -- a plant kind id
  count INTEGER NOT NULL CHECK (count >= 0),
  PRIMARY KEY (item, kind)
);

-- 5. Things found once and kept: recipes and goals.
CREATE TABLE found (
  what     TEXT NOT NULL, -- 'recipe' | 'goal'
  id       TEXT NOT NULL, -- a crafted kind id, or a goal id
  found_on TEXT NOT NULL,
  PRIMARY KEY (what, id)
);

-- 6. The favours on offer. Private: loaded by hand from a file outside the
-- repository, written by nothing in the application, never exported (R-33).
CREATE TABLE favour_menu (
  id         TEXT PRIMARY KEY,
  title      TEXT NOT NULL,                                 -- what she reads
  price      INTEGER NOT NULL CHECK (price BETWEEN 1 AND 99),
  phone_line TEXT NOT NULL,                                 -- what his phone shows
  position   INTEGER NOT NULL
);

-- 7. Picked favours: her tickets.
CREATE TABLE favours (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  favour_id TEXT NOT NULL,
  price     INTEGER NOT NULL, -- what it cost when picked
  picked_on TEXT NOT NULL,
  done      INTEGER NOT NULL DEFAULT 0
);

-- A garden that already has an owner starts the economy from the beginning. A
-- new one gets both rows from `POST /api/setup`.
INSERT INTO yard (id) SELECT 1 WHERE EXISTS (SELECT 1 FROM access WHERE role = 'owner');
INSERT INTO purse (id, started_on)
SELECT 1, COALESCE((SELECT MIN(planted_on) FROM plants), date('now'))
WHERE EXISTS (SELECT 1 FROM access WHERE role = 'owner');
