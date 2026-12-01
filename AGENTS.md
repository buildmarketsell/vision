# VISION: project rules

## Read before writing any code
1. `/Users/danromanciuc/Documents/BUSINESS OS/💻 CODING/CLAUDE.md` and what it points to. These rules win over anything else in this repo.
2. `IMPLEMENTATION_PLAN.md` and `reference/clonk.png`.
3. `PROGRESS.md` to see where things stand.
4. `docs/blocks.md`: building blocks, and what must never break. Reuse first; update it in the same change.

Use the app with `npm run control -- walk` (how: top of `scripts/control.mjs`), never Dan's own window. Friction → fix it or `docs/friction.md`. Old code that must stay → `docs/cleanup.md`.

## Feature notes: read only what you are changing
A change that touches two areas reads both. Not listed: `grep -ril "<word>" docs/agents`.

| Changing | Read first |
| --- | --- |
| Claude chat or Claude tab: messages, tool rows, permissions, file links in replies, saved chats, chat background | `docs/agents/chat.md` |
| Files tree, file search, image and HTML preview, Markdown images, workspace panel tabs, terminal | `docs/agents/files.md` |
| Boards (Excalidraw) | `docs/agents/boards.md` |
| Calendar or auto-schedule | `docs/agents/calendar.md` |
| Focus, heads-up, the island | `docs/agents/focus.md` |
| The Agents feature | `docs/agents/agents.md` |
| Notion view / Database | `docs/agents/notion.md` |
| To-do or Content | `docs/agents/todo-content.md` |
| Menu, sidebar, tab bar, dashboard, empty workspace, ⌘K search, settings | `docs/agents/shell.md` |
| Anything visual: look, themes, colors, motion, scrollbars, app icon | `docs/agents/look.md` |

- **Decided, don't undo:** a note with Dan's name and a date is a decision. Keep it, even if it looks odd or redundant; if a request clashes with it, say so and ask. When Dan changes his mind, replace the note, don't add a second one.
- Each feature note opens with Role, Get there, Verify, Affects, Keep in mind (`docs/agents/_template.md`). Read the notes named under Affects too, and remove what stopped being true.
- A new note goes in its feature's file, never here. Here: only what applies to every change. A file over about 12 KB (except a single-topic one): split it and add a row. One more feature: one more row.

## Project
VISION is Dan's personal macOS desktop app: a VS Code style workspace with Claude Code built in. Personal use only, never distributed. Stack, layout and build order are in `IMPLEMENTATION_PLAN.md`.

## Conventions
- Branches: `feature/...`, `fix/...`, `experiment/...`. Never work on `main`; reach `main` only with `python3 .claude/hooks/ship.py` (do what it prints, run it again until SHIPPED).
- Commits: `type: short description`. Never push by hand: `ship.py` backs up, and only if GitHub confirms the repo is private.
- Remote: GitHub repo `vision` (account `buildmarketsell`), found PUBLIC on 2026-12-02.
- Claude only through the `claude` CLI. No API keys, never touch its credentials.

## Checks (run on their own before finishing)
- `npm run check` = lint (Oxlint, `.oxlintrc.json`) + typecheck + unit tests. The Stop hook in `.claude/settings.json` runs it and sends failures back. Before merging, also `VISION_HEADLESS=1 npm run test:e2e`.
- Oxlint, not ESLint: TypeScript 7 has no JS API, so typescript-eslint cannot run here (checked 2026-11-17).
- Lint enforces: no `any`, files under 300 lines, no `console.log`, React rules (no ref writes or impure calls during render), and the main/renderer import boundary. A rule is disabled on a line only with `-- reason` saying why the rule is wrong there.
- "Latest value" refs: use `useLatest` (`src/renderer/core/useLatest.ts`), never `ref.current = x` during render.

## Folder layout
- `src/main/`: calendar events and plan blocks for other features (`calendarBridge.ts`), app start (`index.ts`), windows and session restore (`windows.ts`), menu, saved state (`appState.ts` pure, `stateStore.ts` disk), files in userData (`documentStore.ts`), login-shell PATH (`shellEnv.ts`), path checks (`paths.ts`), file system and watcher (`workspace/`).
- `src/preload/index.ts`: the only bridge; exposes `window.vision` (type `VisionApi` in `src/shared/ipc.ts`).
- `src/shared/`: types, IPC channel names (`IPC`), constants (`app.ts`).
- `src/renderer/`: `App.tsx`, `theme.ts` (all design tokens), `styles.css`, `core/` (feature types and index, commands and shortcuts, dock and its actions, workspace store, tab status), `components/` (Sidebar, Markdown, Welcome, Workspace, ErrorBoundary, ContextMenu, fileIcons).
- `src/features/<name>/`: `index.ts` (manifest), `renderer/`, optional `main/`.
- `tests/unit/` (vitest), `tests/e2e/` (Playwright driving Electron, with `fixtures/fake-claude.mjs`, which fakes both the terminal and the stream-json chat).

## Saving to disk
- Every JSON file in userData goes through `createDocumentStore` (`src/main/documentStore.ts`, unit tested in a temp folder): one write at a time through a temp file, mode 600, secrets encrypted in its `write`, a failed save never blocks later ones and is retried at quit, and a file that can't be read is moved aside as `<name>.damaged-<time>` instead of being overwritten. Lists that windows show use `createJsonListStore` on top of it. Never write your own readFileSync/writeFile store (before 2026-11-23 there were five copies, and one failed save stopped all later saves of that file).

## Adding a feature
1. Create `src/features/<name>/index.ts` exporting a `Feature` (see `src/renderer/core/feature.ts`).
2. Add it to `src/features/registry.ts`. If it has main-process code, add its register function to `src/main/registry.ts`.
3. New IPC: add the channel to `IPC` and the method to `VisionApi` in `src/shared/ipc.ts`, then to `src/preload/index.ts`. Validate every argument in main; paths must pass `isInsideFolder`.
4. Features never import each other's files. Shared things go in `src/renderer/core` or `src/renderer/components`.

## Design rules (Apple principles + Dan's coding rules)
- System font (San Francisco) and SF Mono; type classes `.title`, `.display`, `.caption`, `.section-label` carry size-specific tracking. Don't add fonts.
- Feedback on press (`:active`), animate only transform and opacity, easing `var(--ease)` (critically damped, no overshoot). Every animation has a calmer version under `prefers-reduced-motion`.
- Glass only on the two side panels (Dan chose it on 2026-11-19, replacing "solid surfaces only"): docked, the window is see-through and macOS's own frosted glass shows behind them (`vibrancy: 'sidebar'` in `windows.ts`; `body:has(.app-shell)` is transparent and each `main` paints `--color-card`); floating (peek), they blur the page with `backdrop-filter`. Tints are `--color-glass*` in every theme; macOS's light/dark follows the theme (`app.setScheme` → `nativeTheme.themeSource`). Reduce Transparency makes them solid again. `visualEffectState: 'active'` keeps the glass when VISION isn't the front app: with 'followWindow' macOS turned docked panels flat gray, which Dan didn't like (2026-11-20). Everything else stays solid; depth comes from `--shadow-card`, `--shadow-control`, `--shadow-popover`.
- Nested corners are concentric: inner radius = outer radius minus the inset.
- Menus and popovers grow from where they were opened (`transform-origin`).

## Page layout (Dan, 2026-11-20: "make some general rules for the future that will ensure everything looks nice")
Every page that fills the window uses the shared page frame in `styles.css`; never invent a page's own margins, widths or title size. To-do's board once sat 24px from the window edge with the menus hidden while every other page was centered.
- `.page-column`: centered, `--page-width` 900px, side margin `--page-gutter` (24px on narrow windows up to 96px on wide, like Notion), top `--page-top`. Dashboards add `data-width="wide"` (1200px). VISION's Notion pages use the same tokens.
- `.page-title`: the one big title (32px, bold). Icon above, controls below, in that order.
- `.page-wide`: boards and wide tables run to the window's right edge but start exactly under the title.
- `.page-bleed`: lists whose rows have their own padding bleed into the margin, so row text lines up with the title and only hover backgrounds stick out.
- A page's own rule that changes the frame's padding or margin uses a compound selector (`.content-column.page-column`), so it wins whatever order the CSS files load in.
- Spacing only from the 4/8/12/16/24/32/48 scale (`--space-*`), colors only from theme tokens.
- Check every new page with the menu and sidebar both open and hidden, at 1440 and 900 wide. `tests/e2e/pageFrame.spec.ts` checks To-do, Content and Settings that way; add each new page to its list.

## Rebuild and restart (Dan's routine)
- When a change is done and tested, merge it into `main` and push. Then offer to rebuild and restart: restarting closes Dan's open chats, so ask first (he has said yes every time so far).
- Restart: quit VISION, `npm run dist` (with `ELECTRON_RUN_AS_NODE` unset), copy it to Applications (`ditto dist/mac-arm64/VISION.app /Applications/VISION.app`), then open `/Applications/VISION.app` with a clean environment (`env -i HOME=… USER=… SHELL=… LANG=… PATH=/usr/bin:/bin:/usr/sbin:/sbin open …`). Launched straight from a Claude Code session, VISION inherits its `CLAUDE_CODE_*` variables and the Claude panes inside it warn "Transcript saving is off".

## Gotchas
- Automated runs (tests, screenshots) must set `VISION_HEADLESS=1`: windows render but never show and there is no Dock icon, so nothing pops up on Dan's screen. The e2e tests already do.
- Tabs with `renderer: 'always'` (Claude, editors) draw on dockview's overlay layer, not inside the pane; style `.dv-render-overlay` too (its corners are rounded in styles.css).
- Tailwind scans `src/features` through `@source` in `styles.css`; keep that line or feature styles vanish.
- When run from inside VS Code, `ELECTRON_RUN_AS_NODE=1` is set and Electron starts as plain Node. The tests and `npm run dev` remove it; for any other Electron command, run `unset ELECTRON_RUN_AS_NODE` first.
- Never touch `window.webContents` after a window closes (it throws); use `WindowContext.webContents`.
- node-pty uses its prebuilt binary (no rebuild). `scripts/postinstall.mjs` makes its `spawn-helper` executable because npm blocks node-pty's own install script.
