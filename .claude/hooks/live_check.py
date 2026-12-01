"""Checks docs/recovery.md: is this project's data backed up, was a restore practised lately, can a bad release be undone?

Run from the project root: python3 .claude/hooks/live_check.py. Rules behind it: 💻 CODING/guides/live.md in Dan's BUSINESS OS.
Standard library only, works with macOS's own Python 3.9.
"""
import re
import sys
from datetime import date, datetime
from pathlib import Path

DRILL_FILE = Path.home() / "Library/Application Support/business-os-data-backup/last-drill"
MAX_DAYS = 45


def problems(root, drill_file=DRILL_FILE, today=None):
    today = today or date.today()
    path = root / "docs/recovery.md"
    if not path.exists():
        return ["docs/recovery.md is missing: copy it from the check kit's starter."]
    fields = dict(re.findall(r"^(Data|Backup|Last drill|Online|Health|Roll back): *(.*\S)", path.read_text(), re.M))
    out = []

    def need(key, why):
        if not fields.get(key) or fields[key].startswith(("?", "none")):
            out.append(f"docs/recovery.md: '{key}:' {why}")

    if not fields.get("Data") or fields["Data"].startswith("?"):
        out.append("docs/recovery.md: 'Data:' say what is stored and where, or 'none'")
    elif fields["Data"] != "none":
        need("Backup", "say where the copy goes: off this Mac, where the app itself can't delete it")
        drill = fields.get("Last drill", "")
        if drill == "automatic":
            drill = drill_file.read_text().strip()[:10] if drill_file.exists() else ""
        if drill == "before first real use":
            pass  # Allowed only while nobody uses it: Online must still be 'no'.
        else:
            try:
                age = (today - datetime.strptime(drill, "%Y-%m-%d").date()).days
            except ValueError:
                age = None
            if age is None or age < 0:
                out.append("docs/recovery.md: 'Last drill:' the date a restore was practised, 'automatic' (app in data-backup), or 'before first real use'")
            elif age > MAX_DAYS:
                out.append(f"docs/recovery.md: the last restore drill was {age} days ago. Practise one now (guides/live.md), then write the date")
        if drill == "before first real use" and fields.get("Online") != "no":
            out.append("docs/recovery.md: it is online, so a restore must be practised first")
    online = fields.get("Online", "")
    if not online or online.startswith("?"):
        out.append("docs/recovery.md: 'Online:' no, or the address")
    elif online != "no":
        need("Health", "the address that says which commit is live")
        need("Roll back", "the command that puts the previous version back")
    return out


if __name__ == "__main__":
    found = problems(Path.cwd())
    print("\n".join(found), end="\n" if found else "")
    sys.exit(1 if found else 0)
