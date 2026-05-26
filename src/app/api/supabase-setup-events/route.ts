import { NextResponse } from 'next/server'

/**
 * GET /api/supabase-setup-events
 * Returns the SQL needed to create the game_events table in Supabase.
 * The user needs to run this SQL in the Supabase SQL Editor.
 */
export async function GET() {
  const sql = `
-- Create game_events table for tracking player performance in games
CREATE TABLE IF NOT EXISTS public.game_events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  game_id UUID REFERENCES public.games(id) ON DELETE CASCADE,
  player_id UUID REFERENCES public.players(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  inning INTEGER NOT NULL DEFAULT 1,
  inning_half TEXT DEFAULT 'top',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.game_events ENABLE ROW LEVEL SECURITY;

-- Allow public read access
CREATE POLICY "Allow public read access on game_events"
  ON public.game_events FOR SELECT
  USING (true);

-- Allow public insert access
CREATE POLICY "Allow public insert access on game_events"
  ON public.game_events FOR INSERT
  WITH CHECK (true);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_game_events_game_id ON public.game_events(game_id);
CREATE INDEX IF NOT EXISTS idx_game_events_player_id ON public.game_events(player_id);
CREATE INDEX IF NOT EXISTS idx_game_events_event_type ON public.game_events(event_type);
`.trim()

  return NextResponse.json({
    sql,
    message: 'Run this SQL in your Supabase SQL Editor to create the game_events table.',
    link: 'https://supabase.com/dashboard/project/ckxglwyvugjgzmfxyhxv/sqleditor',
  })
}
