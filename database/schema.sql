CREATE TABLE daily_results (
  puzzle_date DATE NOT NULL,
  player_id UUID NOT NULL,
  result SMALLINT NOT NULL CHECK (result BETWEEN 0 AND 6),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (puzzle_date, player_id)
);
