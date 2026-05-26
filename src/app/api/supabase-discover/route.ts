import { NextResponse } from 'next/server'
import { isSupabaseConfigured } from '@/lib/supabase'

const EXPECTED_TABLES = ['leagues', 'teams', 'players', 'matches', 'match_events']

const EXPECTED_COLUMNS: Record<string, string[]> = {
  leagues: ['id', 'name', 'season', 'logo', 'created_at', 'updated_at'],
  teams: ['id', 'name', 'short_name', 'color', 'logo', 'league_id', 'created_at', 'updated_at'],
  players: ['id', 'first_name', 'last_name', 'number', 'position', 'bats', 'throws', 'birth_date', 'nationality', 'photo', 'team_id', 'created_at', 'updated_at'],
  matches: ['id', 'round', 'date', 'status', 'home_score', 'away_score', 'home_hits', 'away_hits', 'home_errors', 'away_errors', 'innings', 'home_team_id', 'away_team_id', 'league_id', 'created_at', 'updated_at'],
  match_events: ['id', 'match_id', 'player_id', 'event_type', 'inning', 'created_at'],
}

export async function GET() {
  try {
    // Check if Supabase is configured
    if (!isSupabaseConfigured()) {
      return NextResponse.json({
        connected: false,
        tables: {},
        suggestions: ['Configure Supabase credentials first using the setup endpoint.'],
      })
    }

    // Dynamically import to avoid initialization issues when not configured
    const { getSupabaseForApi } = await import('@/lib/supabase')
    const client = getSupabaseForApi()

    // Test connection
    let connected = false
    try {
      const { error } = await client.from('leagues').select('id').limit(1)
      // If no error or table not found, connection works
      connected = !error || error.code === '42P01'
    } catch {
      connected = false
    }

    if (!connected) {
      return NextResponse.json({
        connected: false,
        tables: {},
        suggestions: ['Could not connect to Supabase. Check your credentials.'],
      })
    }

    // Discover each expected table
    const tables: Record<string, { exists: boolean; rowCount: number; columns: string[] }> = {}
    const suggestions: string[] = []

    for (const tableName of EXPECTED_TABLES) {
      try {
        // Try to query the table
        const { data, error, count } = await client
          .from(tableName)
          .select('*', { count: 'exact' })
          .limit(1)

        if (error) {
          tables[tableName] = {
            exists: false,
            rowCount: 0,
            columns: [],
          }
          suggestions.push(`Table "${tableName}" does not exist. Run the SQL migration to create it.`)
          continue
        }

        // Extract column names from data
        let columns: string[] = []
        if (data && data.length > 0) {
          columns = Object.keys(data[0])
        } else {
          // Table exists but is empty - discover columns by probing
          columns = await discoverColumns(client, tableName)
        }

        tables[tableName] = {
          exists: true,
          rowCount: count ?? 0,
          columns,
        }

        // Check for schema differences
        const expectedCols = EXPECTED_COLUMNS[tableName] || []
        const missingCols = expectedCols.filter(
          (col) => !columns.includes(col) && !['logo', 'photo'].includes(col)
        )
        if (missingCols.length > 0) {
          suggestions.push(
            `Table "${tableName}" is missing columns: ${missingCols.join(', ')}. Consider running the migration again.`
          )
        }

        // Check for empty tables
        if ((count ?? 0) === 0) {
          suggestions.push(`Table "${tableName}" is empty. Run the seed endpoint to populate data.`)
        }
      } catch {
        tables[tableName] = {
          exists: false,
          rowCount: 0,
          columns: [],
        }
        suggestions.push(`Table "${tableName}" could not be accessed.`)
      }
    }

    // Add general suggestions
    const existingTables = Object.values(tables).filter((t) => t.exists)
    const emptyTables = Object.values(tables).filter((t) => t.exists && t.rowCount === 0)

    if (existingTables.length === 0) {
      suggestions.push('No tables found. Run the SQL migration and then seed the database.')
    } else if (emptyTables.length > 0 && emptyTables.length === existingTables.length) {
      suggestions.push('All tables exist but are empty. Use the seed endpoint to populate data.')
    } else if (emptyTables.length > 0) {
      suggestions.push('Some tables are empty. Consider seeding the database.')
    }

    // Check if all expected tables exist and have data
    const allExist = EXPECTED_TABLES.every((t) => tables[t]?.exists)
    const allHaveData = EXPECTED_TABLES.every((t) => tables[t]?.exists && tables[t].rowCount > 0)

    if (allExist && allHaveData) {
      suggestions.push('Database is fully configured and has data. No action needed.')
    }

    return NextResponse.json({
      connected: true,
      tables,
      suggestions,
    })
  } catch (error) {
    console.error('Supabase discover error:', error)
    return NextResponse.json(
      { error: 'Failed to discover schema', details: String(error), connected: false, tables: {}, suggestions: ['An error occurred while discovering the schema.'] },
      { status: 500 }
    )
  }
}

async function discoverColumns(
  client: { from: (table: string) => { select: (cols: string) => { limit: (n: number) => Promise<{ error: { message: string } | null }> } } },
  tableName: string
): Promise<string[]> {
  // For empty tables, probe known column names
  const allPossibleColumns = new Set<string>()
  for (const cols of Object.values(EXPECTED_COLUMNS)) {
    for (const col of cols) {
      allPossibleColumns.add(col)
    }
  }

  const foundColumns: string[] = []

  for (const col of allPossibleColumns) {
    try {
      const { error } = await client
        .from(tableName)
        .select(col)
        .limit(0)

      if (!error) {
        foundColumns.push(col)
      }
    } catch {
      // Column doesn't exist, skip
    }
  }

  return foundColumns
}
