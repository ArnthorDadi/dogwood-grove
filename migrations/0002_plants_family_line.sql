-- The newest plant of a family, hybrids left out, in one index seek: the
-- check-in write picks the next variety as the successor of that plant's
-- (FR-019, FRD §7.2), so its reads do not grow with the garden's history.
-- Additive only (G2).
CREATE INDEX plants_by_family_line ON plants (family, id) WHERE is_cross = 0;
