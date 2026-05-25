-- =============================================================================
-- Baseball League Management - Supabase Schema
-- =============================================================================
-- Run this SQL in the Supabase SQL Editor to set up the database.
-- =============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================================================
-- LEAGUES
-- =============================================================================
CREATE TABLE leagues (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name        TEXT NOT NULL,
  season      TEXT NOT NULL,
  logo        TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =============================================================================
-- TEAMS
-- =============================================================================
CREATE TABLE teams (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name        TEXT NOT NULL,
  short_name  TEXT NOT NULL,
  color       TEXT NOT NULL DEFAULT '#22c55e',
  logo        TEXT,
  league_id   UUID NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_teams_league_id ON teams(league_id);

-- =============================================================================
-- PLAYERS
-- =============================================================================
CREATE TABLE players (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  first_name  TEXT NOT NULL,
  last_name   TEXT NOT NULL,
  number      INTEGER NOT NULL,
  position    TEXT NOT NULL,  -- P, C, 1B, 2B, 3B, SS, LF, CF, RF, DH
  bats        TEXT NOT NULL DEFAULT 'R',  -- R (Right), L (Left), S (Switch)
  throws      TEXT NOT NULL DEFAULT 'R',  -- R, L
  birth_date  DATE,
  nationality TEXT,
  photo       TEXT,
  team_id     UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_players_team_id ON players(team_id);
CREATE INDEX idx_players_position ON players(position);

-- =============================================================================
-- MATCHES
-- =============================================================================
CREATE TABLE matches (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  round         INTEGER NOT NULL,
  date          TIMESTAMPTZ NOT NULL,
  status        TEXT NOT NULL DEFAULT 'SCHEDULED',  -- SCHEDULED, LIVE, FINISHED, POSTPONED
  home_score    INTEGER NOT NULL DEFAULT 0,
  away_score    INTEGER NOT NULL DEFAULT 0,
  home_hits     INTEGER NOT NULL DEFAULT 0,
  away_hits     INTEGER NOT NULL DEFAULT 0,
  home_errors   INTEGER NOT NULL DEFAULT 0,
  away_errors   INTEGER NOT NULL DEFAULT 0,
  innings       INTEGER NOT NULL DEFAULT 9,
  home_team_id  UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  away_team_id  UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  league_id     UUID NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_matches_home_team_id ON matches(home_team_id);
CREATE INDEX idx_matches_away_team_id ON matches(away_team_id);
CREATE INDEX idx_matches_league_id ON matches(league_id);
CREATE INDEX idx_matches_status ON matches(status);
CREATE INDEX idx_matches_round ON matches(round);

-- =============================================================================
-- MATCH EVENTS
-- =============================================================================
CREATE TABLE match_events (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  match_id    UUID NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
  player_id   UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  event_type  TEXT NOT NULL,  -- HIT, HOME_RUN, RBI, STRIKEOUT, WALK, STOLEN_BASE, DOUBLE, TRIPLE, ERROR, HIT_BY_PITCH, SAC_FLY, COMPLETE_GAME, SHUTOUT, SAVE
  inning      INTEGER NOT NULL,  -- 1-9+
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_match_events_match_id ON match_events(match_id);
CREATE INDEX idx_match_events_player_id ON match_events(player_id);
CREATE INDEX idx_match_events_event_type ON match_events(event_type);

-- =============================================================================
-- UPDATED_AT TRIGGER
-- =============================================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_leagues_updated_at BEFORE UPDATE ON leagues
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER set_teams_updated_at BEFORE UPDATE ON teams
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER set_players_updated_at BEFORE UPDATE ON players
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER set_matches_updated_at BEFORE UPDATE ON matches
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =============================================================================
-- ROW LEVEL SECURITY (RLS)
-- =============================================================================
-- Enable RLS on all tables
ALTER TABLE leagues ENABLE ROW LEVEL SECURITY;
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE players ENABLE ROW LEVEL SECURITY;
ALTER TABLE matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE match_events ENABLE ROW LEVEL SECURITY;

-- Public read access (anon key)
CREATE POLICY "Public read leagues" ON leagues FOR SELECT USING (true);
CREATE POLICY "Public read teams" ON teams FOR SELECT USING (true);
CREATE POLICY "Public read players" ON players FOR SELECT USING (true);
CREATE POLICY "Public read matches" ON matches FOR SELECT USING (true);
CREATE POLICY "Public read match_events" ON match_events FOR SELECT USING (true);

-- Service role has full access (handled automatically by Supabase)
