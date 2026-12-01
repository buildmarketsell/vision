# VISION notes: files

- **Role:** browse, preview and edit the workspace
- **Get there:** the files panel, or ⌘P
- **Verify:** `explorerFinder.spec.ts`, `fileSearch.spec.ts`, `htmlPreview.spec.ts`, `workspace.spec.ts`
- **Affects:** chat (file links), boards, notion (files on disk), shell (search)
- **Keep in mind:** everything below

## Images in Markdown
- Pasted or dropped images are saved in `images/` next to the note (`src/shared/markdownImages.ts`, main side `saveImageNextTo`). Chosen 2026-11-17 so pictures sit with the note they belong to; it matches the BUSINESS OS rule (`assets/` = templates, `outputs/images/` = generated).
- Local images reach the page only through `vision-file://local/<path>` (`src/main/workspace/imageProtocol.ts`): image extensions only, inside an open folder only. The CSP `img-src` and DOMPurify's `ALLOWED_URI_REGEXP` in `Markdown.tsx` both list the scheme; keep the three in sync.

## HTML preview (Dan, 2026-11-19: "if im coding an html page ... preview it directly inside VISION")
- `.html`/`.htm` tabs open in Preview with a Preview / Code switch and a reload button (`HtmlPreview.tsx`). The frame loads the file from disk through `vision-preview://local/<path>` (`src/main/workspace/previewProtocol.ts`), so relative CSS, JS, images and fonts work. It reloads after each save and when any file in the page's folder changes.
- Safety: the frame is sandboxed without same-origin (its scripts can't reach VISION), and the scheme serves only web file types inside an open folder, never anything hidden (`.env`, `.git`): rules in `src/shared/htmlPreview.ts`, unit tested; the e2e test checks a page can't read `.env`. The scheme is registered in the same `registerSchemesAsPrivileged` call as images (Electron allows one). CSP `frame-src` lists it.
- Next (not built): a browser tab for local dev servers (`localhost:5173`).

## Workspace panel tabs (Dan, 2026-11-19)
- The Workspace sidebar has VS Code-style tabs in its top row (`WorkspacePanel.tsx`, `header` on the view): Files, Claude, Calendar, from features' `workspaceTabs` in registry order. Files shows the folder name and its action buttons below the tabs. Calendar here is the quick "what's next" list (`CalendarView`), not the week page. Replaced the short-lived Usage button.

## Terminal light / dark
- Sun/moon button in the Claude panel header (Terminal view) switches every terminal; remembered in localStorage (`src/renderer/core/terminalTheme.ts`, shared because Settings sets it too). It sets `body[data-terminal-theme]`, which overrides the `--color-terminal-*` variables (terminal.css), so terminal-colored parts of the chat follow too.
- Claude Code's own colors follow on their own: with its theme on `auto` it asks the terminal for its background (OSC 11) at start, and xterm.js answers with the current one. Checked 2026-11-17 in Claude's debug log (`detected=light`). A terminal already open keeps Claude's colors until Restart.
