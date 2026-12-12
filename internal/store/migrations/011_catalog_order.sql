-- Match catalogOrder. A page of 50 problems should not sort the full archive.
CREATE INDEX problems_catalog ON problems(
  idx = 'cses', CASE WHEN idx = 'cses' THEN contest_id ELSE -contest_id END, idx
);
