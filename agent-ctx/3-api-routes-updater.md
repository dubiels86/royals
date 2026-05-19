# Task 3 - API Routes Updater

## Task
Update all API routes for baseball stats

## Work Summary

All 7 API route files updated from soccer/football to baseball:

1. **`/src/app/api/league/route.ts`** - Standings with W-L-PCT-GB, top 10 HR hitters, top 10 RBI leaders
2. **`/src/app/api/matches/route.ts`** - Added status/teamId filters, R-H-E-innings data, events by inning
3. **`/src/app/api/teams/route.ts`** - W-L record, runsFor/runsAgainst, hitsFor/hitsAgainst
4. **`/src/app/api/teams/[id]/route.ts`** - Team detail with bats/throws, R-H-E in results, teamAVG/HR/RBI
5. **`/src/app/api/players/route.ts`** - Full batter stats (AVG/SLG/OBP/OPS), pitcher stats (CG/SHO/SV)
6. **`/src/app/api/players/[id]/route.ts`** - Structured stats object, isPitcher flag, recent match events
7. **`/src/app/api/stats/route.ts`** - Top 15 AVG/HR/RBI, top 10 SB/ERA/SO/SV, runs by position, home/away win%

## Key Decisions
- No draws in baseball (unlike soccer)
- Deterministic AB padding via hash of player ID for realistic AVG values
- Pitcher strikeouts = 0 in current data model (STRIKEOUT events attributed to batters)
- Used `params: Promise<{ id: string }>` pattern for Next.js 16 dynamic routes
