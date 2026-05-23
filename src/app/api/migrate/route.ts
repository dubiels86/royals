import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const { dbPassword } = await request.json()

    if (!dbPassword) {
      return NextResponse.json({ error: 'Database password is required' }, { status: 400 })
    }

    // Dynamic import of pg
    const { Client } = await import('pg')

    const client = new Client({
      host: 'aws-0-us-east-1.pooler.supabase.com',
      port: 6543,
      database: 'postgres',
      user: 'postgres.ckxglwyvugjgzmfxyhxv',
      password: dbPassword,
      ssl: { rejectUnauthorized: false },
      connectionTimeoutMillis: 15000,
    })

    try {
      await client.connect()
    } catch (connErr: any) {
      return NextResponse.json({ 
        error: `Connection failed: ${connErr.message}. Make sure the database password is correct.` 
      }, { status: 400 })
    }

    const results: string[] = []

    try {
      // Create match_events table
      await client.query(`
        CREATE TABLE IF NOT EXISTS match_events (
          id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
          game_id UUID NOT NULL REFERENCES games(id) ON DELETE CASCADE,
          player_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
          event_type VARCHAR(20) NOT NULL,
          inning INTEGER,
          value INTEGER DEFAULT 1,
          description TEXT,
          created_at TIMESTAMPTZ DEFAULT NOW(),
          updated_at TIMESTAMPTZ DEFAULT NOW()
        );
      `)
      results.push('✅ match_events table created')

      // Create indexes
      await client.query(`CREATE INDEX IF NOT EXISTS idx_match_events_player_id ON match_events(player_id);`)
      await client.query(`CREATE INDEX IF NOT EXISTS idx_match_events_game_id ON match_events(game_id);`)
      results.push('✅ Indexes created')

      // Enable RLS
      await client.query(`ALTER TABLE match_events ENABLE ROW LEVEL SECURITY;`)
      results.push('✅ RLS enabled')

      // Create policy
      await client.query(`CREATE POLICY "Service role full access" ON match_events FOR ALL USING (true) WITH CHECK (true);`)
      results.push('✅ Policy created')

      // Verify
      const check = await client.query("SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'match_events' ORDER BY ordinal_position")
      results.push(`✅ Verification: ${check.rows.length} columns found`)

      await client.end()

      return NextResponse.json({ success: true, results })
    } catch (queryErr: any) {
      await client.end()
      return NextResponse.json({ 
        error: `SQL execution failed: ${queryErr.message}`,
        partialResults: results 
      }, { status: 500 })
    }
  } catch (error: any) {
    return NextResponse.json({ error: `Server error: ${error.message}` }, { status: 500 })
  }
}
