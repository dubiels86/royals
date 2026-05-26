---
Task ID: 1
Agent: Main Agent
Task: Add ability to edit career/lifetime statistics when logged in as admin

Work Log:
- Explored existing project structure and understood the codebase
- Found existing auth system (NextAuth Credentials provider with password "royals2026")
- Found existing admin tab with per-game match events editor
- Found estadisticas-tab showing career stats from aggregated match_events
- Created API route `/api/career-stats/route.ts` with PUT endpoint to update career stats
  - Requires super_admin authentication (requireSuperAdmin)
  - Deletes all existing match_events for the player and replaces with new totals
  - Recalculates team_stats after update
- Added `updateCareerStats` function to `api.ts` for frontend consumption
- Updated `estadisticas-tab.tsx` with comprehensive edit UI:
  - Shows "EDITAR" badge in header when admin is logged in
  - Added pencil edit buttons on each player row in leader boards (visible only to admins)
  - Added pencil edit buttons in Full Roster Stats section (hover-revealed for admins)
  - Created EditCareerStatsDialog with:
    - Batter stats editing (all 12 event types with +/- buttons and direct input)
    - Pitcher stats editing (for pitchers, all 10 event types)
    - Computed stats preview (AVG, OBP, SLG, OPS, ERA, WHIP calculated live)
    - Save button that calls the career-stats API
    - Proper key-based state management for player switching
- Added logout button in header when admin is logged in
- All code passes lint checks

Stage Summary:
- Authentication already existed (NextAuth + Credentials, password: royals2026)
- Career stats can now be edited by logged-in admins directly from the Estadísticas tab
- API endpoint: PUT /api/career-stats (requires super_admin auth)
- Edit buttons appear on player stats rows when admin is authenticated
- Dialog provides full editing capabilities with live preview of computed stats
