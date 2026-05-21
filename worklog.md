---
Task ID: 1
Agent: Main Agent
Task: Implement player CRUD operations (add, edit, delete) with constraint that players with registered statistics cannot be deleted

Work Log:
- Inspected existing Supabase database schema: players, teams, games, standings, team_stats, leagues tables
- Discovered no match_events or player_stats table exists in Supabase (needed for individual stat tracking)
- Attempted to create match_events table via multiple approaches (Supabase REST API, Management API, PostgreSQL direct connection) - all failed due to auth/schema limitations
- Added POST /api/players endpoint for creating new players with validation (required fields: first_name, last_name, team_id; team must exist)
- Added DELETE /api/players/[id] endpoint with two-level constraint check:
  1. First checks match_events table (future-proof for when table is created)
  2. Falls back to checking if player's team has finished games in the games table
- Updated PUT /api/players/[id] to also accept team_id for team transfers
- Added createPlayer() and deletePlayer() helper functions to src/lib/api.ts
- Rewrote JugadoresTab component with full CRUD UI:
  - "Add Player" button (green + icon) in search bar
  - AddPlayerDialog with form: name, last name, nickname, number, position, team, bat hand, throw hand
  - Edit dialog now includes team selector for team transfers
  - Delete button with AlertDialog confirmation
  - Delete constraint error displayed in red banner within confirmation dialog
  - Proper toast notifications for success/error states
- All API endpoints tested and working correctly
- Lint passes with no errors

Stage Summary:
- Players can now be added, edited, and deleted through the UI
- Delete constraint works: players on teams with finished games cannot be deleted
- match_events table still needs to be created in Supabase (requires dashboard SQL editor access)
- Once match_events is created, the delete constraint will also check individual player stats
