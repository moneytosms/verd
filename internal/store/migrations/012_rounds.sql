-- A round is a session over problems of one's own choosing, as a JSON list of IDs.
ALTER TABLE session ADD COLUMN problems TEXT NOT NULL DEFAULT '';
