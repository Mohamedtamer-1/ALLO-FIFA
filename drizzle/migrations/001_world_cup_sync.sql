-- World Cup data management schema additions
-- Run: npm run db:migrate:wc

DO $$ BEGIN
  CREATE TYPE sync_log_status AS ENUM ('running', 'success', 'failed', 'partial');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE teams ADD COLUMN IF NOT EXISTS is_eliminated boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS match_player_stats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id uuid NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  player_id uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  team_id uuid NOT NULL REFERENCES teams(id),
  is_starting boolean NOT NULL DEFAULT false,
  minutes_played smallint NOT NULL DEFAULT 0,
  goals smallint NOT NULL DEFAULT 0,
  assists smallint NOT NULL DEFAULT 0,
  yellow_cards smallint NOT NULL DEFAULT 0,
  red_cards smallint NOT NULL DEFAULT 0,
  clean_sheet boolean NOT NULL DEFAULT false,
  synced_at timestamp,
  UNIQUE (match_id, player_id)
);

CREATE INDEX IF NOT EXISTS idx_match_player_stats_match ON match_player_stats(match_id);

CREATE TABLE IF NOT EXISTS sync_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_type text NOT NULL,
  status sync_log_status NOT NULL DEFAULT 'running',
  message text,
  metadata jsonb,
  started_at timestamp NOT NULL DEFAULT now(),
  completed_at timestamp
);

CREATE INDEX IF NOT EXISTS idx_sync_logs_job_type ON sync_logs(job_type, started_at);
