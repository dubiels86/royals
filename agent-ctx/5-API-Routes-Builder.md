---
Task ID: 5
Agent: API Routes Builder
Task: Build all API routes for league management app

Work Log:
- Created /src/app/api/league/route.ts - GET league info with computed standings and top 10 scorers
- Created /src/app/api/matches/route.ts - GET matches with round/status/teamId filters, grouped by round
- Created /src/app/api/teams/route.ts - GET all teams with player count and W/D/L stats
- Created /src/app/api/teams/[id]/route.ts - GET team detail with players, matches, and full standings stats
- Created /src/app/api/players/route.ts - GET all players with teamId/position/search filters and computed stats
- Created /src/app/api/players/[id]/route.ts - GET player profile with full stats, events, and recent matches
- Created /src/app/api/stats/route.ts - GET league-wide statistics

Stage Summary:
- All 7 API route files created and functional
- ESLint passes with zero errors
- Dev server running without issues
