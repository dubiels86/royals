import { NextRequest, NextResponse } from 'next/server'
import { createClient, SupabaseClient } from '@supabase/supabase-js'

// Our expected baseball schema tables and their key columns
const EXPECTED_SCHEMA: Record<string, string[]> = {
  leagues: ['id', 'name', 'season', 'logo', 'created_at', 'updated_at'],
  teams: ['id', 'name', 'short_name', 'color', 'logo', 'league_id', 'created_at', 'updated_at'],
  players: ['id', 'first_name', 'last_name', 'number', 'position', 'bats', 'throws', 'birth_date', 'nationality', 'photo', 'team_id', 'created_at', 'updated_at'],
  matches: ['id', 'round', 'date', 'status', 'home_score', 'away_score', 'home_hits', 'away_hits', 'home_errors', 'away_errors', 'innings', 'home_team_id', 'away_team_id', 'league_id', 'created_at', 'updated_at'],
  match_events: ['id', 'match_id', 'player_id', 'event_type', 'inning', 'created_at'],
}

// Possible table name variations to try discovering
const TABLE_ALIASES: Record<string, string[]> = {
  leagues: ['leagues', 'league', 'ligas', 'liga'],
  teams: ['teams', 'team', 'equipos', 'equipo'],
  players: ['players', 'player', 'jugadores', 'jugador'],
  matches: ['matches', 'match', 'juegos', 'juego', 'games', 'game', 'partidos', 'partido'],
  match_events: ['match_events', 'match_event', 'events', 'event', 'eventos', 'evento'],
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { url, serviceKey } = body

    if (!url || !serviceKey) {
      return NextResponse.json(
        { error: 'Missing required fields: url, serviceKey' },
        { status: 400 }
      )
    }

    // Validate URL format
    try {
      new URL(url)
    } catch {
      return NextResponse.json(
        { error: 'Invalid Supabase URL format' },
        { status: 400 }
      )
    }

    const client = createClient(url, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })

    // Discover all tables and their columns
    const discoveredTables: Record<string, { columns: string[]; rowCount: number }> = {}

    // Try to query information_schema.columns via RPC if available,
    // otherwise fall back to probing each table
    const allPossibleTables = new Set<string>()
    for (const aliases of Object.values(TABLE_ALIASES)) {
      for (const alias of aliases) {
        allPossibleTables.add(alias)
      }
    }

    // Probe each possible table name
    for (const tableName of allPossibleTables) {
      const result = await probeTable(client, tableName)
      if (result.exists) {
        discoveredTables[tableName] = {
          columns: result.columns,
          rowCount: result.rowCount,
        }
      }
    }

    // Map discovered tables to our expected schema
    const mapping: Record<string, string | null> = {}
    let compatible = true

    for (const [expectedTable, expectedColumns] of Object.entries(EXPECTED_SCHEMA)) {
      const aliases = TABLE_ALIASES[expectedTable] || [expectedTable]
      let mappedTable: string | null = null

      for (const alias of aliases) {
        if (discoveredTables[alias]) {
          mappedTable = alias
          break
        }
      }

      mapping[expectedTable] = mappedTable

      // Check compatibility: if a table is found, verify it has the essential columns
      if (mappedTable && discoveredTables[mappedTable]) {
        const discoveredColumns = discoveredTables[mappedTable].columns
        // Essential columns are the ones without defaults (id, name, etc.)
        const essentialColumns = expectedColumns.filter(
          (col) => !['created_at', 'updated_at', 'logo', 'photo'].includes(col)
        )
        const missingColumns = essentialColumns.filter(
          (col) => !discoveredColumns.includes(col)
        )
        if (missingColumns.length > 0) {
          compatible = false
        }
      } else {
        // Missing table means not fully compatible
        compatible = false
      }
    }

    return NextResponse.json({
      tables: discoveredTables,
      compatible,
      mapping,
    })
  } catch (error) {
    console.error('Supabase schema discovery error:', error)
    return NextResponse.json(
      { error: 'Failed to discover schema', details: String(error) },
      { status: 500 }
    )
  }
}

async function probeTable(
  client: SupabaseClient,
  tableName: string
): Promise<{ exists: boolean; columns: string[]; rowCount: number }> {
  try {
    // Try selecting a single row to check if the table exists and get columns
    const { data, error, count } = await client
      .from(tableName)
      .select('*', { count: 'exact' })
      .limit(1)

    if (error) {
      // Table doesn't exist or we don't have access
      return { exists: false, columns: [], rowCount: 0 }
    }

    // Extract column names from the returned data
    let columns: string[] = []
    if (data && data.length > 0) {
      columns = Object.keys(data[0])
    } else {
      // If table is empty, try to get columns from an insert attempt (dry run)
      // Alternatively, try select with specific known columns
      columns = await discoverColumnsForEmptyTable(client, tableName)
    }

    return {
      exists: true,
      columns,
      rowCount: count ?? 0,
    }
  } catch {
    return { exists: false, columns: [], rowCount: 0 }
  }
}

async function discoverColumnsForEmptyTable(
  client: SupabaseClient,
  tableName: string
): Promise<string[]> {
  // For empty tables, we try selecting known column names from our schema
  // to determine which columns exist
  const allPossibleColumns = new Set<string>()
  for (const cols of Object.values(EXPECTED_SCHEMA)) {
    for (const col of cols) {
      allPossibleColumns.add(col)
    }
  }

  const foundColumns: string[] = []

  // Try selecting each column individually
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
