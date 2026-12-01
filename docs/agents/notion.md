# VISION notes: notion

- **Role:** write pages and databases
- **Get there:** menu, Database
- **Verify:** `npm run control -- look Database`; `notion.spec.ts`, `databases.spec.ts`
- **Affects:** look (shared page frame), shell (tabs, search)
- **Keep in mind:** everything below

## Notion view (`src/features/notion/`)
- The table icon in the sidebar's icon row turns the whole window into Notion (Dan, 2026-11-19: "when i click on the button i want a notion view to open… everything changes. but the buttons up there dont"). A sidebar view with `main` replaces the panes (`Workspace.tsx`); the panes stay mounted underneath so Claude chats keep running, and any new tab (⌘T) switches back to them (`showPanes` in `Dock.tsx`). `ownBottomBar` hides the Claude button row. The active view lives in `core/activeView.ts`.
- VISION's own pages, not Dan's real Notion (Dan chose this, 2026-11-19). Saved app-wide in `userData/pages.json` and `databases.json`. Both sync through `createSyncedList` (`renderer/syncedList.ts`): edits show at once, page edits save 300 ms after typing stops (flushed on quit), broadcasts are skipped while saves are on their way.
- Pages: parent (sub-pages), emoji icon, cover (Notion color or an image shrunk to WebP, max 1.5 MB as a data URL), favorite, blocks. Blocks are a flat list with `indent` (Tab nests; a closed toggle hides deeper blocks). Pure logic in `src/shared/pageOps.ts` (unit tested): markdown shortcuts, what Enter makes, numbering, moving.
- Editor (`BlockEditor.tsx`, keys in `editorActions.ts`): one textarea per block. After an edit the caret is placed after the redraw (`FocusKeeper.focus`); arrows use `focusNow`. Two siblings must never share a React key: the title and the block list once did and left stale titles on screen.
- Databases: typed columns (Title always first), Notion's nine tag colors (`--color-tag-*`), table and board (grouped by the first Select), rows open in a side peek with notes. Shown full page, inline in a page (`/database`), or in an old dock tab (`DatabasePanel`, kept so saved layouts restore). Edits are pure in `src/shared/databaseOps.ts`.
