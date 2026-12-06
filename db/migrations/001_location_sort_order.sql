-- Review feedback: location_no was doing two jobs (part of the key AND the
-- playthrough order). Give locations their own sort_order so the order can
-- change without touching any keys.
ALTER TABLE locations ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0;

-- Keep today's order: locations were numbered in playthrough order.
UPDATE locations SET sort_order = location_no;
