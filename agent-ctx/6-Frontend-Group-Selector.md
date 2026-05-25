# Task 6: Frontend Group Selector

## Agent: Frontend-Group-Selector

## Task
Update baseball league app frontend components to support group selection (Grupo A / Grupo B).

## Work Completed

### Files Modified
1. **`/src/app/page.tsx`** - Added GroupSelector component, updated LeagueHeader, added selectedGroup to motion.div key
2. **`/src/components/tabs/liga-tab.tsx`** - Added selectedGroup to queryKey and queryFn
3. **`/src/components/tabs/calendario-tab.tsx`** - Added selectedGroup to queryKey and queryFn
4. **`/src/components/tabs/equipos-tab.tsx`** - Added selectedGroup to queryKey and queryFn
5. **`/src/components/tabs/jugadores-tab.tsx`** - Added selectedGroup to queryKey and queryFn
6. **`/src/components/tabs/estadisticas-tab.tsx`** - Added selectedGroup to queryKey and queryFn
7. **`/worklog.md`** - Updated with task 6 entry

### Key Changes
- GroupSelector component with "GA" / "GB" toggle buttons placed in header
- LeagueHeader shows "Estrellas de la Capital" and "Grupo {A|B} · 2026"
- All useQuery calls include `selectedGroup` in their `queryKey`
- All fetch function calls pass `selectedGroup` as parameter
- TabContent re-mounts when group changes via `key={`${activeTab}-${selectedGroup}`}`

### Verification
- Lint check: PASSED (no errors)
- Dev server: Compiling and serving pages successfully
