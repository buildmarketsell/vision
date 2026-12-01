# VISION notes: agents

- **Role:** run and talk to several Claude agents in one place
- **Get there:** menu, Agents
- **Verify:** `npm run control -- look agents`; `agents.spec.ts`
- **Affects:** chat (they share the Claude process and chat parts)
- **Keep in mind:** everything below

## Agents (`src/features/agents/`, Dan 2026-11-23, after Bupsy, bupsy.si)
- Spec: `docs/specs/2026-11-23-agents.md`; words in `GLOSSARY.md` (agent, job, face, trust level, waiting on you, routine, fresh chat, handoff note). Design copied from Bupsy's SwiftUI app (its `docs/06-design.md`), code written fresh.
- Main owns every agent's chat (`agentRuns.ts`): one `claude -p` per agent, started by its first message, stopped after 10 idle minutes (`VISION_AGENT_IDLE_MS`), so chats keep running on any page and idle agents cost nothing. Main runs the same pure reducer as the windows (`src/shared/chat/`, moved from the Claude tab) and sends every change as `{ agentId, version, action }`; a window takes a snapshot (`agents.chat`) and applies only later versions (`useAgentChat`).
- The Claude process is started by `src/main/claude/claudeProcess.ts`, shared with the chat tabs. Agents pick their chat id up front (`--session-id`) and resume it when its transcript exists in the agent's folder; there is no "started" flag to drift.
- The job (and the handoff note) go in `--append-system-prompt`, kept short because it is sent with every message. Trust levels → flags in `trustFlags` (Never ask = `--dangerously-skip-permissions`). Changing folder, job, trust or model restarts the process when it is idle.
- Fresh chat: the agent is sent `HANDOFF_PROMPT`; its reply becomes `handoffNote`, the agent gets a new session id, the chat starts over.
- Routines (`src/shared/routines.ts`, pure and unit tested): checked every 30 s while VISION runs; a run missed while it was closed fires once at the next check. The message reaches the agent as "Routine: …".
- Notifications only when no VISION window is focused: "<name> needs you" and "<name> finished a routine"; a click opens the agent (`agents:open`).
- Look: Bupsy's pink is the theme token `agentPink` (+ `agentPinkSoft`, `agentOnPink`) in every theme; greys come from the theme. Faces are Bupsy's 14-shape gallery as SVG (`AgentFace.tsx`), colours `FACE_COLOURS` are data like board colours. Only working, waiting, done and failed faces move.
- The Agents page has its own layout (Bupsy's column + card), so it is not in `pageFrame.spec.ts`.
- Test: `agents.spec.ts` (fake Claude: chat, approval from Waiting on you, trust, routine Run now, fresh chat, ⌘K).
