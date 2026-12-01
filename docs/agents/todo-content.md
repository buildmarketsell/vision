# VISION notes: todo-content

- **Role:** keep to-dos and content ideas
- **Get there:** menu, To-do or Content
- **Verify:** `npm run control -- look To-do` and `look Content`; `todo-calendar.spec.ts`, `content.spec.ts`
- **Affects:** calendar and focus (both read and change to-dos, `src/main/todoList.ts`), dashboard
- **Keep in mind:** everything below

## To-do (`src/features/todo/`)
- Saved on this Mac in `userData/todos.json` (Dan chose this over syncing Notion Tasks, 2026-11-19), app-wide, through `src/main/jsonListStore.ts` (shared with the Inbox). Statuses To do / In progress / Done (`src/shared/todos.ts`).
- Looks like Notion's Tasks board (Dan, 2026-11-23: "replicate as closely as possible"): status pills with a dot (`--color-status-*`), counts and + / New in the column's status color, white cards with a hairline border, Notion's view tabs, and the blue New (`--color-notion-blue`) at the right end of the board's last column (`.todo-board-frame` is as wide as the columns). New, a column's + and a column's New all open a typing card in that column (`useTodoAdding`).
- Picking To-do in the menu fills the window with the To-do page (no sidebar panel). The page has a List / Board switch, remembered in localStorage. Board: drag cards between columns; right-click a row or card to rename, move or delete; double-click to rename.

## Content (`src/features/content/`)
- Menu item for Dan's content work (Dan, 2026-11-20: "we're going to add a lot of stuff there"). First part: a dashboard of YouTube and Instagram numbers (`ContentPage.tsx`), full page, no sidebar panel. New content tools go on this page or as sections next to it.
- YouTube: an API key from Dan's Google Cloud project (YouTube Data API v3) + his channel handle; public numbers only (subscribers, total views, videos, latest 12 videos). Watch time would need a Google sign-in with `yt-analytics.readonly`: not built. Instagram: a long-lived token from a Meta app (Instagram API with Instagram login; Business/Creator accounts only); profile, latest posts, 28-day insights. The token is renewed weekly (`refresh_access_token`).
- Both checked against the platform before saving, so a wrong key never replaces a working one. Secrets encrypted in `userData/content.json` via `src/main/secrets.ts` (shared with Calendar). Main caches 10 minutes (YouTube's free quota).
- One reading a day per platform is saved (`history`, kept after disconnecting) and draws the growth line and "+N in 7 days"; logic in `src/shared/content.ts` (unit tested). Numbers are formatted in English on purpose (`format.ts`).
- Charts are bklit's "gradient glow" (Dan, 2026-11-20, bklit.com/recipes): a smooth line (monotone curve, never overshoots a reading; `chartPath.ts`, unit tested) over an accent fill that fades down and out at both sides, no grid; hover shows a dot, a tooltip card and the date as a dark pill. YouTube's chart switches Subscribers / Views (the shared `.segmented` switch). Focus the chart and use ← → to read each day. Tiles with history get bklit's "quiet sparkline". Styles in `chart.css`; colors follow the accent.
- Tests: `VISION_CONTENT_TEST_BASE` points both APIs at `tests/e2e/fixtures/fake-social.ts`; `content.spec.ts`.
