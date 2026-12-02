# Recovery

Checked on every ship (`live_check.py`). Rules: `guides/live.md` in BUSINESS OS `💻 CODING/`.

Data: to-dos, plan, agents, databases, inbox, focus log and settings in ~/Library/Application Support/VISION. Boards and files are not in it: they live in the folders Dan opens, which have their own backups (BUSINESS OS is in git) or none
Backup: private GitHub branch app-data, daily (BUSINESS OS `scripts/data-backup/cli.py`). Not the Calendar and social logins: sign in again
Last drill: automatic: vision
Online: no
Log: ~/Library/Logs/VISION/main.log

## Restore, step by step

1. Quit VISION. Never write into its folder while it runs: it saves over it.
2. `python3 scripts/data-backup/cli.py restore vision <empty folder>` from BUSINESS OS (`--version <commit>` for an older day).
3. Look at it: copy `todos.json` and `databases.json` into a test folder and start with `VISION_USER_DATA`. Not `agents.json`, `plan.json` or `state.json`: a copy must not start agents, write to the calendar or reopen Dan's folders.
4. With Dan's OK: move the live files to a dated folder next to it, put the restored ones in, open VISION, check.
