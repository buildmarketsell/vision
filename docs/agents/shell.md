# VISION notes: shell

- **Role:** move around VISION
- **Get there:** always on screen
- **Verify:** `npm run control -- walk`; `sidebar.spec.ts`, `palette.spec.ts`, `dashboard.spec.ts`, `emptyDock.spec.ts`, `pageFrame.spec.ts`
- **Affects:** every feature (menu, tabs, search, dashboard)
- **Keep in mind:** everything below

## Menu (left) and sidebar (right) (Dan, 2026-11-19)
- Left: the feature menu (`FeatureMenu.tsx`), Notion-style rows in registry order: Workspace, Dashboard, To-do, Boards, Database, Calendar, Content, Agents, Inbox, and Settings pinned at the bottom (`pinBottom`). New features show up here; Dan has many planned. Its button sits right of the traffic lights (76px) and never moves; ⌘\\ does the same. Saved per folder as `menuCollapsed`.
- Right: the sidebar (`Sidebar.tsx`) shows the picked feature's panel (files for Workspace), folder name on top, Claude button at the bottom, resized from its left edge. Button top right; ⌘⇧\\ and View menu. Saved per folder as `sidebarCollapsed`, width as `sidebarWidth`.
- Each menu item opens its own thing (Dan, 2026-11-19: "each view from the menu should open its thing"): a view's `main` fills the window instead of the panes (which stay alive underneath). Workspace and Claude show the panes; To-do, Boards (the board picked on the right), Database, Calendar (week), Inbox and Settings have pages. A view without `component` has no sidebar panel, so the sidebar steps aside (To-do, Inbox, Settings). Pages without `ownTopBar` get an empty 36px top row for the lights and buttons.
- The two panel buttons are portaled to the end of `<body>`: Electron applies drag areas in page order, so a page's draggable top row placed after a button swallowed its clicks in the real window (Dan couldn't open the menu on the Inbox page, 2026-11-19). Tests can't click through drag areas; `sidebar.spec.ts` checks the order instead.
- Anything that measures itself (auto-height boxes, terminals) can mount hidden behind a menu page and measure 0: skip the measurement then. The chat box shrank to nothing when VISION started on Inbox (2026-11-19); `sidebar.spec.ts` guards it.
- Hidden panels peek like Notion: hovering the window edge (`.edge-zone`) or the panel button slides the panel out floating over the page; leaving closes it after 250 ms (`usePeek`).
- Top row is 36px like Notion's tab bar (`titleBarHeight` in `theme.ts`, traffic lights at y 12 in `windows.ts`; change both together). With the menu hidden, the top-left pane's strip (`.dock-corner`) leaves `--title-bar-inset` (112px); with the sidebar hidden, the top-right one (`.dock-corner-right`) leaves `--title-bar-inset-right` (44px). Both measured in `Dock.tsx`.

## Tab bar (Dan, 2026-11-27: "the same look for the upper bar with the tabs as notion")
- Notion's tab bar: white like the page, a hairline under it, rounded 28px tabs with no dividers; only the open tab is gray (`--color-row-selected`), others gray on hover. A "+" after the last tab opens a new Claude session like ⌘T (`NewTabButton.tsx`). Styles in `styles/dock.css`; `workspace.spec.ts` checks it.

## Dashboard (`src/features/dashboard/`, Dan 2026-11-23: "the most important things that i can choose")
- Each feature adds its own card through `dashboardCards` in its manifest (like `searchProviders`); the Dashboard only draws the frame, title and Customize. **A new feature that has something worth glancing at adds a card**; never put feature logic in the Dashboard.
- Cards today: Today (calendar), To-do (tick off in place), Agents, Focus (start, pause, stop), Claude usage, Content, Inbox. Default order `DEFAULT_ORDER` in `DashboardPage.tsx`.
- Customize: move up/down, hide, show again. Choices in localStorage `vision.dashboard`; order and hiding are pure in `src/shared/dashboard.ts` (unit tested): new cards join at the end, cards of removed features are forgotten.
- Shared page frame (`page-column` wide) with `scrollbar-gutter: stable both-edges`, because the page always scrolls and the scrollbar otherwise pushed the column off center (`pageFrame.spec.ts` caught it).
- Test: `dashboard.spec.ts`.

## Empty workspace (Dan, 2026-11-23)
- With every tab closed, the dock's watermark (`watermarkComponent` in `Dock.tsx`) shows `core/EmptyDock.tsx`: a moving contour map with one centered "New Claude chat" button (runs `claude.new`, same as ⌘T). Its top 36px is a drag region so the window still moves.
- The map is KokonutUI's Topo Background (MIT, credit lines in each file), split into `components/topo/`: `noise.ts`, `contours.ts` (marching squares, elevation labels), `topoField.ts` (drift, cursor hill, click ripples), `topoRenderer.ts` (canvas loop; stops while hidden, still under reduced motion), `TopoBackground.tsx`. Lines use the CSS `color` of `.topo` (`--color-text-muted`), so themes follow.
- The Claude mark on the orange button takes the button's text color (`--color-claude` overridden in `empty-dock.css`), or it vanishes.
- Test: `emptyDock.spec.ts`. The e2e tests run the built app: `npm run build` before running one spec alone.

## ⌘K search (Dan, 2026-11-23: "something like [Raycast] so i can search for anything in the app")
- ⌘K (command `palette.open`, registered in `App.tsx`) toggles `core/palette/CommandPalette.tsx`: one big field, grouped results, footer with the keys; ↑↓ Enter Esc. Portaled to the body; mounted only while open, so each ⌘K starts empty.
- Empty: Places (every menu view) and Commands (every registered command, with its shortcut). Typing: matching places and commands, then each feature's `searchProviders` (`SearchProvider` in `core/feature.ts`), asked 120 ms after typing stops, 6 results per section. Ranking is pure in `src/shared/palette.ts` (unit tested): every word must match, accents ignored.
- Providers today: Files (`fs.search`, same as ⌘P), Past chats, Pages, To-dos. **A new feature adds its own provider to its manifest** so ⌘K finds its things; never add feature logic to the palette.
- Results that open a tab call `showPanes()` (`core/activeView.ts`) first, so a full-page view (To-do, Calendar) doesn't hide the new tab.
- Test: `palette.spec.ts`.

## Settings (gear after the Inbox)
- `src/features/settings/`: the sidebar view for settings, and where Dan will add his other app features (Dan, 2026-11-17). Each new setting or feature gets its own section in `SettingsView.tsx`; state shared with another feature goes in `src/renderer/core`.
