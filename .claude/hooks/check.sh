#!/bin/bash
# Claude Code "Stop" hook: runs the project's checks before Claude may say it is done.
# Fails → exit 2, and the errors go back to Claude to fix. Still failing on the next stop → lets it stop,
# so it cannot loop forever, but warns Dan. Skips when nothing changed since the last pass.
# Install: see README.md in this folder. Tests: test_check.sh.

input=$(cat)
second_stop=no
echo "$input" | grep -q '"stop_hook_active": *true' && second_stop=yes

cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
git rev-parse --git-dir >/dev/null 2>&1 || exit 0

state_file="$(git rev-parse --git-dir)/claude-check-ok"
state=$( { git rev-parse HEAD 2>/dev/null; git status --porcelain; git diff HEAD 2>/dev/null
  # git diff leaves out new files: add their contents, or a later edit to one would go unseen.
  git ls-files -z --others --exclude-standard | xargs -0 shasum 2>/dev/null; } | shasum | cut -d' ' -f1)
[ -f "$state_file" ] && [ "$(cat "$state_file")" = "$state" ] && exit 0

if [ -f package.json ] && grep -q '"check":' package.json; then
  cmd="npm run check --silent"
elif [ -f pyproject.toml ]; then
  cmd="uv run ruff check ."
  [ -d tests ] && cmd="$cmd && uv run pytest -q"
else
  exit 0
fi
# Block list, control tool, logs and git hook (check-kit/README.md).
[ -f .claude/hooks/project_check.py ] && cmd="python3 .claude/hooks/project_check.py && $cmd"

output=$(env -u ELECTRON_RUN_AS_NODE bash -c "$cmd" 2>&1)
if [ $? -eq 0 ]; then
  echo "$state" > "$state_file"
  exit 0
fi

if [ "$second_stop" = yes ]; then
  # Fixed text on purpose: check output could break the JSON.
  echo '{"systemMessage": "WARNING: the automatic checks are still failing after a fix attempt. This work is not done: do not merge it or rely on it yet."}'
  exit 0
fi

{
  echo "The project's checks failed ($cmd). Fix the cause (not the symptom, no disabling rules) before saying you are done. If you cannot, tell Dan plainly what fails."
  echo "$output" | tail -60
} >&2
exit 2
