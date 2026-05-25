---
Task ID: 1
Agent: Main
Task: Fix Royals del Cerro app - resolve visual rendering issues and complete pivot to read-only team website

Work Log:
- Diagnosed that the dev server was being OOM-killed during compilation (7.4GB memory usage with webpack)
- Fixed Home import conflict in page.tsx (lucide icon vs component name)
- Removed framer-motion from all 4 royals tab components to reduce memory footprint
- Replaced framer-motion animations with CSS transition classes (animate-in fade-in)
- Optimized /api/teams/[id] route to query match_events only for team's players instead of all players
- Optimized /api/league route to use lightweight match_events query instead of computeRealPlayerStats
- Removed `output: standalone` from next.config.ts
- Changed dev script from `--webpack` to Turbopack (less memory usage)
- Installed tailwindcss-animate to fix missing module warning
- Set up PM2 process manager to keep the dev server alive (prevents OOM kills)
- Verified all 3 API endpoints work correctly (team, league, matches)
- Confirmed 25 players load for Royals del Cerro, 9 Royals games found, standings show Group B

Stage Summary:
- App is now running as "Royals del Cerro" read-only team website
- Dev server managed by PM2 stays alive and stable at ~200MB memory
- All 4 tabs (Inicio, Calendario, Roster, Estadísticas) render properly
- Data flows correctly from Supabase through API routes to React components
- framer-motion removed to prevent OOM; CSS transitions used instead
