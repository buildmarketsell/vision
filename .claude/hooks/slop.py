"""Slop ratchet: dead code and bad habits may only go down. Run from the project root: python3 .claude/hooks/slop.py [--update]

Counts Knip's findings (unused files, exports, packages), Oxlint's warnings by rule, and banner comments, and compares them with .slop.json.
More than before fails. Fewer: --update writes the lower number down. It never raises one.
"""
import json
import re
import subprocess
import sys
from collections import Counter
from pathlib import Path

BANNER = re.compile(r"^\s*(//|#|/?\*)\s*[-=*#─═]{6,}")
CODE = (".ts", ".tsx", ".js", ".mjs", ".css", ".py")


def run(*command):
    done = subprocess.run(command, capture_output=True, text=True, stdin=subprocess.DEVNULL)
    try:
        return json.loads(done.stdout)
    except ValueError:
        sys.exit(f"slop: {' '.join(command)} did not run:\n{(done.stdout + done.stderr)[-800:]}")


def count():
    found, places = Counter(), {}

    def add(kind, place):
        found[kind] += 1
        places.setdefault(kind, []).append(place)

    if Path("knip.json").exists():
        for issue in run("npx", "--no-install", "knip", "--reporter", "json", "--no-exit-code", "--no-progress")["issues"]:
            for kind, items in issue.items():
                for item in items if isinstance(items, list) else []:
                    add(f"knip {kind}", f"{issue['file']} {item.get('name', '') if isinstance(item, dict) else item}")
    if Path(".oxlintrc.json").exists():
        for item in run("npx", "--no-install", "oxlint", "-f", "json")["diagnostics"]:
            if item["severity"] == "warning":
                add(item["code"], f"{item['filename']}: {item['message']}")
    files = subprocess.run(["git", "ls-files", "-z", "--cached", "--others", "--exclude-standard"], capture_output=True, text=True).stdout.split("\0")
    for name in files:
        if name.endswith(CODE) and Path(name).is_file():
            for number, line in enumerate(Path(name).read_text(errors="replace").splitlines(), 1):
                if BANNER.match(line):
                    add("banner comments", f"{name}:{number}")
    return found, places


if __name__ == "__main__":
    file = Path(".slop.json")
    found, places = count()
    first = not file.exists()
    if first and "--update" not in sys.argv:
        sys.exit("slop: .slop.json is missing. Write today's numbers with: python3 .claude/hooks/slop.py --update")
    allowed = dict(found) if first else json.loads(file.read_text())
    worse = {k: n for k, n in found.items() if n > allowed.get(k, 0)}
    for kind, number in worse.items():
        print(f"slop: {kind} went from {allowed.get(kind, 0)} to {number}. Remove what this change added (delete dead code, drop needless exports, split long functions):")
        print("\n".join(f"  {place}" for place in places[kind][:80]))
    if worse:
        sys.exit(1)
    if "--update" in sys.argv:
        file.write_text(json.dumps({k: found[k] for k in sorted(found)}, indent=1) + "\n")
    elif any(found.get(k, 0) < n for k, n in allowed.items()):
        print("slop: lower than before. Keep it: python3 .claude/hooks/slop.py --update")
