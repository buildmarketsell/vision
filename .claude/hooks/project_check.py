"""Checks that a code project has its block list, control tool, friction and cleanup logs, and that the list is true.

Run from the project root: python3 .claude/hooks/project_check.py [path/to/blocks.md]
With a path, only that block list is checked. Standard library only, works with macOS's own Python 3.9.
Format of the list: check-kit/README.md in Dan's BUSINESS OS.
"""
import json
import os
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path.cwd()
TICKED = re.compile(r"`([^`]+)`")


def block_problems(name):
    path = ROOT / name
    if not path.exists():
        return [f"{name} is missing: list the project's building blocks, one line each."]
    text = path.read_text()
    problems, listed = [], set()
    for line in text.split("## Must never break")[0].splitlines():
        if not line.startswith("- `"):
            continue
        # Paths come first, then ": what it is for".
        head, _, purpose = line.partition("`:")
        paths = TICKED.findall(head + "`")
        listed.update(paths)
        if not purpose.strip():
            problems.append(f"{name}: say what it is for after a colon: {line}")
        for item in paths:
            if not (ROOT / item).exists():
                problems.append(f"{name} lists {item}, which does not exist. Fix the path, or drop it if the block was removed.")
    covers = re.search(r"<!-- covers: (.+?) -->", text)
    if not covers:
        problems.append(f"{name} needs a '<!-- covers: src/shared/*.ts ... -->' line saying which files must be listed.")
    for pattern in covers.group(1).split() if covers else []:
        files = [p.relative_to(ROOT).as_posix() for p in ROOT.glob(pattern) if p.is_file()]
        if not files:
            problems.append(f"{name}: covers pattern {pattern} matches no file. Update it.")
        problems += [f"{f} is a shared block but is not in {name}. Reuse an existing block if one fits, otherwise add a line."
                     for f in sorted(set(files) - listed)]
    if "## Must never break" not in text:
        problems.append(f"{name} needs a '## Must never break' section.")
    return problems


def has_control():
    package = ROOT / "package.json"
    if package.exists() and "control" in json.loads(package.read_text()).get("scripts", {}):
        return True
    return (ROOT / "scripts/control.py").exists()


def project_problems():
    problems = block_problems("docs/blocks.md")
    for name in ("docs/friction.md", "docs/cleanup.md", ".githooks/commit-msg"):
        if not (ROOT / name).exists():
            problems.append(f"{name} is missing: copy it from the check kit.")
    if not has_control():
        problems.append("No control tool: add a 'control' script to package.json, or scripts/control.py (check-kit/README.md).")
    hooks = subprocess.run(["git", "config", "core.hooksPath"], capture_output=True, text=True).stdout.strip()
    if hooks != ".githooks":
        problems.append("Git hooks are off here. Run: git config core.hooksPath .githooks")
    elif not os.access(ROOT / ".githooks/commit-msg", os.X_OK) and (ROOT / ".githooks/commit-msg").exists():
        problems.append("Run: chmod +x .githooks/commit-msg")
    return problems


if __name__ == "__main__":
    found = block_problems(sys.argv[1]) if len(sys.argv) > 1 else project_problems()
    for problem in found:
        print(problem)
    sys.exit(1 if found else 0)
