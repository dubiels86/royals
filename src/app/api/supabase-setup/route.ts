import { NextResponse } from 'next/server'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!

export async function POST() {
  if (!SUPABASE_URL || !SERVICE_KEY) {
    return NextResponse.json({ error: 'Supabase not configured' }, { status: 400 })
  }

  try {
    // Create game_events table using Supabase SQL API
    const sqlResponse = await fetch(`${SUPABASE_URL}/rest/v1/rpc/pgmeta`, {
      method: 'POST',
      headers: {
        'apikey': SERVICE_KEY,
        'Authorization': `Bearer ${SERVICE_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    })

    // If RPC doesn't work, try direct table creation via the management API
    // Since we can't easily run DDL via REST, let's try a different approach:
    // Check if game_events already exists
    const checkResponse = await fetch(`${SUPABASE_URL}/rest/v1/game_events?select=id&limit=1`, {
      headers: {
        'apikey': SERVICE_KEY,
        'Authorization': `Bearer ${SERVICE_KEY}`,
      },
    })

    if (checkResponse.ok) {
      return NextResponse.json({ status: 'game_events table already exists' })
    }

    // Table doesn't exist - we need to create it via SQL
    // Use Supabase's SQL execution endpoint
    const createTableSQL = `
      CREATE TABLE IF NOT EXISTS public.game_events (
        id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
        game_id UUID REFERENCES public.games(id) ON DELETE CASCADE,
        player_id UUID REFERENCES public.players(id) ON DELETE CASCADE,
        event_type TEXT NOT NULL,
        inning INTEGER,
        inning_half TEXT,
        description TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );

      -- Enable RLS
      ALTER TABLE public.game_events ENABLE ROW LEVEL SECURITY;

      -- Create policy for anon key access
      CREATE POLICY "Allow anon read access" ON public.game_events FOR SELECT USING (true);
      CREATE POLICY "Allow service role full access" ON public.game_events FOR ALL USING (true) WITH CHECK (true);

      -- Create index for faster queries
      CREATE INDEX IF NOT EXISTS idx_game_events_game_id ON public.game_events(game_id);
      CREATE INDEX IF NOT EXISTS idx_game_events_player_id ON public.game_events(player_id);
      CREATE INDEX IF NOT EXISTS idx_game_events_event_type ON public.game_events(event_type);
    `

    // Try the Supabase Management API for SQL execution
    // We'll use the PostgreSQL connection approach
    const result = await fetch(`${SUPABASE_URL}/pg/query`, {
      method: 'POST',
      headers: {
        'apikey': SERVICE_KEY,
        'Authorization': `Bearer ${SERVICE_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query: createTableSQL }),
    })

    if (result.ok) {
      return NextResponse.json({ status: 'game_events table created successfully' })
    }

    // If direct SQL doesn't work, return instructions
    return NextResponse.json({
      status: 'needs_manual_setup',
      message: 'Could not create table automatically. Please run the SQL in Supabase Dashboard.',
      sql: createTableSQL,
    })
  } catch (error) {
    return NextResponse.json({
      error: 'Failed to setup',
      details: error instanceof Error ? error.message : String(error),
    }, { status: 500 })
  }
}
