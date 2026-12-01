"""Finds keys and personal data in what a branch adds, commit by commit: something added and later removed is still in the history.

  python3 .claude/hooks/scan.py [<from>..<to>]     default main..HEAD
Never prints what it found, only where. False alarm: a pattern in 'scan_allow' in main's .ship.json, with Dan's data never in it.
Standard library only.
"""
import json
import re
import subprocess
import sys

KEYS = {
    "API key": r"sk-[A-Za-z0-9_-]{20,}|AIza[A-Za-z0-9_-]{30,}|AKIA[A-Z0-9]{16}|shp(?:at|ca|pa|ss)_[a-fA-F0-9]{32}|[rs]k_live_[A-Za-z0-9]{16,}",
    "token": r"gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|xox[abprs]-[A-Za-z0-9-]{20,}|ya29\.[A-Za-z0-9_-]{30,}|GOCSPX-[A-Za-z0-9_-]{15,}|\beyJ[A-Za-z0-9_-]{15,}\.eyJ[A-Za-z0-9_-]{15,}\.",
    "private key": r"-----BEGIN [A-Z ]*PRIVATE KEY",
    "password in a link": r"://[^/\s:@]+:[^/\s:@{}$<]{6,}@",
    "secret value": r"(?i)(?:secret|password|passwd|api_?key|access_?token)[\"']?\s*[:=]\s*[\"'][A-Za-z0-9+/_-]{24,}[\"']",
    "bank account": r"\b(?:ES\d{2}(?: ?\d{4}){5}|RO\d{2} ?[A-Z]{4}(?: ?[A-Z0-9]{4}){4})\b",
    "tax ID": r"\b(?:[XYZ]\d{7}|\d{8})[A-HJ-NP-TV-Z]\b",
    "email address": r"\b[\w.+-]+@(?!example\.|test\.|t\b|localhost|users\.noreply|anthropic\.com)(?:[\w-]+\.)+(?:com|es|ro|net|org|io|eu)\b",
}
FILES = re.compile(r"(^|/)(\.env(\.(?!example$).*)?|.*\.(pem|p12|key)|id_(rsa|ed25519)|credentials\.json)$")


def git(*args):
    done = subprocess.run(["git", "-c", "core.quotePath=false", *args], capture_output=True, text=True, errors="replace")
    if done.returncode:
        sys.exit(f"scan: git {args[0]} failed, so nothing is proven: {done.stderr.strip()}")
    return done.stdout


def findings(span, allow):
    out, commit, file, number = [], "", "", 0
    # remerge: only what a merge itself added, not what it brought in. --text: a binary file is read too.
    for line in git("log", "-p", "--diff-merges=remerge", "-U0", "--text", "--no-color", "--no-ext-diff", "--no-renames", "--format=@@commit %h", span).split("\n"):
        if line.startswith("@@commit "):
            commit = line[9:]
        elif line.startswith("+++ "):
            file = line[6:] if line.startswith("+++ b/") else ""
            if file and FILES.search(file):
                out.append(f"{commit} {file}: a file that holds keys")
        elif line.startswith("@@ "):
            match = re.search(r"\+(\d+)", line)
            number = int(match[1]) - 1 if match else 0
        elif line.startswith("+"):
            number += 1
            # Package lists hold authors' emails and checksums.
            kinds = [k for k in KEYS if k != "email address"] if file.endswith(("package-lock.json", "uv.lock")) else KEYS
            for kind in kinds:
                for match in re.finditer(KEYS[kind], line[1:]):
                    if not any(re.search(p, match[0]) for p in allow):
                        out.append(f"{commit} {file}:{number}: looks like a {kind}")
    return sorted(set(out))


if __name__ == "__main__":
    span = sys.argv[1] if len(sys.argv) > 1 else "main..HEAD"
    shown = subprocess.run(["git", "show", "main:.ship.json"], capture_output=True, text=True).stdout
    found = findings(span, json.loads(shown).get("scan_allow", []) if shown else [])
    if found:
        sys.exit("scan: take these out of the branch's history, not only its last version. A real key must also be replaced at its source: tell Dan.\n"
                 + "\n".join(f"- {f}" for f in found[:40]))
