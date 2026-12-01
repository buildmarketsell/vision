# Building blocks

Read before building anything new: reuse or extend a block here instead of writing a second one. The agent that adds, renames, merges or removes a block updates this list in the same change; `project_check.py` fails otherwise. Feature-only code stays out of it.

<!-- covers: src/shared/*.ts src/shared/chat/*.ts src/main/*.ts src/main/workspace/*.ts src/main/claude/*.ts src/renderer/core/*.ts src/renderer/core/*.tsx src/renderer/core/palette/*.ts src/renderer/core/palette/*.tsx src/renderer/components/*.tsx -->

## Saving and app state
- `src/main/documentStore.ts`: one JSON file on disk, saved safely. Every saved file goes through it
- `src/main/jsonListStore.ts`: an app-wide list (to-dos, pages, inbox) that every window hears about
- `src/main/stateStore.ts` `src/main/appState.ts`: what VISION remembers between launches (windows, recent folders, zoom)
- `src/main/secrets.ts`: encrypt and decrypt keys and tokens with the Keychain
- `src/main/todoList.ts`: the one to-do list, shared by To-do and the planner
- `src/renderer/core/pendingWrites.ts`: wait for file writes before a rename or move

## App and windows
- `src/main/index.ts` `src/main/registry.ts`: app start, and the background half of each feature
- `src/main/windows.ts` `src/main/menu.ts` `src/main/appHandlers.ts`: windows, the macOS menu, app-level requests
- `src/main/log.ts`: write an error or a crash to VISION's log (tests have their own)
- `src/shared/crashPlace.ts`: what a crash may say in the log, and how often
- `src/main/shellEnv.ts`: the shell PATH, needed to find `claude`
- `src/shared/ipc.ts` `src/shared/agentsIpc.ts`: every message between window and background, typed
- `src/shared/app.ts`: app name and limits

## Files
- `src/main/paths.ts`: is this path allowed, is this name valid. Use for every path a window sends
- `src/main/workspace/fileSystem.ts` `src/main/workspace/fsHandlers.ts`: list, read, write, rename, move, delete files
- `src/main/workspace/findFiles.ts` `src/shared/fileSearch.ts`: find files by name, rank results, ignore accents
- `src/main/workspace/watcher.ts`: hear about changes on disk
- `src/main/workspace/finderHandlers.ts` `src/renderer/core/treeDrag.ts`: Finder actions and dragging files out
- `src/main/workspace/imageProtocol.ts` `src/shared/markdownImages.ts`: show and save pictures and videos in notes
- `src/main/workspace/previewProtocol.ts` `src/shared/htmlPreview.ts`: preview web pages
- `src/shared/fileMentions.ts`: file paths written in a chat become links
- `src/renderer/core/fileTabs.ts` `src/renderer/core/reveal.ts`: open file tabs, show a path in the files panel

## Claude and agents
- `src/main/claude/claudeProcess.ts` `src/main/claude/claudeExecutable.ts`: run `claude`. Chats and agents both use it
- `src/main/claude/transcripts.ts`: past conversations
- `src/shared/claudeChat.ts`: chat settings and messages (permissions, model, effort)
- `src/shared/chat/chatReducer.ts` `src/shared/chat/chatTypes.ts` `src/shared/chat/eventParsing.ts` `src/shared/chat/sessionInfo.ts`: turn Claude's events into what the chat shows
- `src/shared/agents.ts` `src/shared/routines.ts`: agents, and their scheduled messages

## To-dos, calendar, focus
- `src/shared/todos.ts` `src/shared/inbox.ts`: to-dos and inbox notes, cleaned and changed
- `src/shared/calendar.ts` `src/main/calendarBridge.ts` `src/shared/meetings.ts`: events, sharing them with other features, meeting heads-up
- `src/shared/autoSchedule.ts` `src/shared/plan.ts` `src/shared/planProgress.ts` `src/shared/planWindows.ts`: plan to-dos into free time
- `src/shared/focus.ts` `src/shared/glance.ts` `src/renderer/core/focus.ts`: the focus timer, and what the menu bar and island show
- `src/renderer/core/usePlan.ts`: the latest plan, in a window

## Pages, databases, dashboard, content
- `src/shared/pages.ts` `src/shared/pageOps.ts`: pages and edits to their blocks
- `src/shared/databases.ts` `src/shared/databaseOps.ts`: databases and edits to them
- `src/shared/dashboard.ts`: which cards show, in what order
- `src/shared/content.ts`: YouTube and Instagram numbers, growth

## Window frame
- `src/renderer/core/feature.ts` `src/renderer/core/featureIndex.ts`: what a feature can add to VISION, and looking those up
- `src/renderer/core/commands.ts`: commands and keyboard shortcuts
- `src/renderer/core/palette/CommandPalette.tsx` `src/renderer/core/palette/paletteResults.ts` `src/shared/palette.ts`: the ⌘K search
- `src/renderer/core/Dock.tsx` `src/renderer/core/dockActions.ts` `src/renderer/core/EmptyDock.tsx` `src/renderer/core/PanelTab.tsx` `src/renderer/core/NewTabButton.tsx` `src/renderer/core/tabStatus.ts`: tabs and panes
- `src/renderer/core/activeView.ts` `src/renderer/core/workspaceStore.ts`: the open view and folder
- `src/renderer/components/FeatureMenu.tsx` `src/renderer/components/Sidebar.tsx` `src/renderer/components/SidebarViews.tsx` `src/renderer/components/Workspace.tsx` `src/renderer/components/WorkspacePanel.tsx` `src/renderer/components/Welcome.tsx`: menu, sidebar, main area, first screen

## Pieces of screen
- `src/renderer/components/ContextMenu.tsx` `src/renderer/components/FileLinkMenu.tsx`: right-click menus
- `src/renderer/components/CopyButton.tsx`: copy with a check mark
- `src/renderer/components/ErrorBoundary.tsx`: an error card instead of a broken window
- `src/renderer/components/GlideHighlight.tsx`: the highlight that glides between rows
- `src/renderer/components/Markdown.tsx`: show Markdown safely
- `src/renderer/components/FocusPicker.tsx`: pick how long to focus
- `src/renderer/components/fileIcons.tsx` `src/renderer/components/ClaudeLogo.tsx`: icons

## Look and small helpers
- `src/renderer/core/appTheme.ts` `src/renderer/core/customColors.ts` `src/shared/customColors.ts`: theme and Dan's own colors
- `src/renderer/core/terminalTheme.ts` `src/renderer/core/chatBackdrop.ts` `src/renderer/core/matrixPalettes.ts`: terminal colors, chat animations
- `src/renderer/core/scrollbars.ts`: scrollbars that show only while scrolling
- `src/renderer/core/useLatest.ts` `src/renderer/core/useNow.ts` `src/renderer/core/usePeek.ts` `src/renderer/core/timeAgo.ts`: latest value, current time, hover-to-peek panels, "5 min ago"

## Must never break
- A file that can't be read is moved aside, never overwritten (`documentStore.test.ts`)
- A window reaches only files inside its open folder; every path from a window is checked in the background half
- Window code never touches Node or disk directly (lint)
- Secrets are stored encrypted and never logged; file contents never reach the log
- Features never import each other's files
- Tests and the control tool never touch Dan's real data, accounts or `claude`
