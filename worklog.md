---
Task ID: 1
Agent: Main
Task: Add authentication system and admin stats editing to Royals del Cerro app

Work Log:
- Installed next-auth@4 via bun
- Created .env with NEXTAUTH_SECRET, NEXTAUTH_URL, ADMIN_PASSWORD=royals2026
- Updated /src/app/api/auth/[...nextauth]/route.ts with CredentialsProvider (password-only auth)
- Updated /src/lib/auth.ts to use getServerSession from next-auth with proper admin checking
- Updated /src/app/layout.tsx to include AuthProvider wrapping QueryProvider
- Created /src/components/royals/login-dialog.tsx - password login dialog with lock icon in header
- Created /src/components/royals/admin-tab.tsx - full admin panel with:
  - Game selector (finished + scheduled Royals games)
  - Match events editor with increment/decrement buttons for each stat type
  - Batter stats: VB, H, 2B, 3B, HR, RBI, C, BB, K, BR, BG, SF
  - Pitcher stats: IP, K, H, C, CL, BB, HR, G, P, SV
  - Add/remove players from game
  - Save and Finalize buttons with mutation
  - Auto-invalidates all relevant queries on save
- Updated /src/app/page.tsx with:
  - Admin tab that appears only when authenticated as admin
  - Lock icon in header for non-authenticated users -> opens login dialog
  - Shield icon in header for admin users -> navigates to Admin tab
  - Admin tab in bottom nav bar (only visible to admins)
- Fixed ESLint errors: removed useEffect setState pattern, used direct state update during render
- All lint checks pass cleanly
- Verified auth flow: correct password -> session with super_admin role, wrong password -> empty session
- Verified API protection: POST to /api/match-events returns 403 without auth

Stage Summary:
- Authentication system fully implemented with next-auth v4 Credentials provider
- Admin password: "royals2026" (configurable via ADMIN_PASSWORD env var)
- Admin tab with full stats editing capability
- All API endpoints for writing are protected with requireSuperAdmin()
- Login via lock icon in header, admin tab appears in bottom nav when authenticated
