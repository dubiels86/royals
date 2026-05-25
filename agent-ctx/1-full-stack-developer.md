# Task 1 - Supabase Setup API Endpoints

## Task
Create 4 Supabase setup API endpoints for the baseball league Next.js app

## Work Summary

All 4 API route files created:

1. **`/src/app/api/supabase-setup/route.ts`** - POST endpoint
   - Accepts { url, serviceKey, anonKey }
   - Validates URL format and tests connection
   - Discovers existing tables (leagues, teams, players, matches, match_events)
   - Saves credentials to .env preserving existing variables
   - Resets Supabase clients after saving
   - Returns { success, connection, tables, missingTables, hasData }

2. **`/src/app/api/supabase-schema/route.ts`** - POST endpoint
   - Accepts { url, serviceKey } for temporary connection
   - Probes all possible table name aliases (Spanish/English variants)
   - Discovers columns via select('*').limit(1) or column probing for empty tables
   - Maps discovered tables to expected baseball schema
   - Checks compatibility (missing essential columns)
   - Returns { tables, compatible, mapping }

3. **`/src/app/api/supabase-seed/route.ts`** - POST endpoint
   - Accepts { url, serviceKey } for temporary connection
   - Checks if tables exist; returns error with missing table names if not
   - Skips if tables already have data
   - Cleans existing data in reverse dependency order
   - Seeds: 1 league → 12 teams → 312 players → 198 matches → match events
   - Uses chunked inserts (100 for players, 500 for events)
   - Returns { success, message, stats: { teams, players, matches } }

4. **`/src/app/api/supabase-discover/route.ts`** - GET endpoint
   - Uses configured Supabase client (isSupabaseConfigured check)
   - Discovers each expected table: existence, row count, columns
   - Detects schema differences (missing columns)
   - Provides actionable suggestions
   - Returns { connected, tables, suggestions }

## Key Decisions
- Temporary connections use `createClient` directly from `@supabase/supabase-js` (not singleton)
- supabase-discover uses the singleton `getSupabaseForApi()` since it's a GET with configured credentials
- Seed logic is identical to `/supabase/seed.ts` but with chunked inserts and error handling
- Schema discovery probes table aliases (Spanish/English) for flexibility
- Empty table column discovery uses individual column probing
- ESLint passes with zero errors
