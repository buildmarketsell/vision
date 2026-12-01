"""Finds keys and personal data in what a branch adds, commit by commit: something added and later removed is still in the history.

  python3 .claude/hooks/scan.py [<from>..<to>]     default main..HEAD
Never prints what it found, only where. False alarm: the exact text as a pattern in 'scan_allow' in main's .ship.json (it must match all of it), never Dan's data.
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
    "email address": r"\b[\w.+-]+@(?!(?:[\w-]+\.)*(?:example\.(?:com|org|net)|test|invalid|localhost)\b(?![.-]))(?!users\.noreply\.github\.com\b|anthropic\.com\b)(?:[A-Za-z0-9-]+\.)+[A-Za-z]{2,}\b(?!\()",
}
FILES = re.compile(r"(^|/)(\.env(\.(?!example$).*)?|.*\.(pem|p12|key)|id_(rsa|ed25519)|credentials\.json)$")


def git(*args):
    done = subprocess.run(["git", "-c", "core.quotePath=false", *args], capture_output=True)
    if done.returncode:
        sys.exit(f"scan: git {args[0]} failed, so nothing is proven: {done.stderr.decode(errors='replace').strip()}")
    # Decoded here, so that a bare carriage return stays inside its line.
    return done.stdout.decode(errors="replace")


def look(text, where, allow, kinds=KEYS):
    return [f"{where}: looks like a {kind}" for kind in kinds for match in re.finditer(KEYS[kind], text)
            if not any(re.fullmatch(p, match[0]) for p in allow)]


def findings(span, allow):
    out = []
    for commit in git("log", "--format=%h", span).split():
        out += look(git("log", "-1", "--format=%B", commit), f"{commit} commit message", allow)
        # -z: names come unquoted. -m --root: merges and the first commit too.
        for name in git("diff-tree", "-r", "-m", "--root", "--no-commit-id", "--no-renames", "--diff-filter=d", "--name-only", "-z", commit).split("\0"):
            if FILES.search(name) and span_added(commit, name):
                out.append(f"{commit} {name}: a file that holds keys")
        out += added_lines(commit, allow)
    return sorted(set(out))


def span_added(commit, name):
    """A merge that only brings the file in from main is not this branch's doing."""
    parents = git("log", "-1", "--format=%P", commit).split()
    return len(parents) < 2 or not any(subprocess.run(["git", "cat-file", "-e", f"{p}:{name}"], capture_output=True).returncode == 0 for p in parents)


def added_lines(commit, allow):
    out, file, number, left = [], "", 0, 0
    # remerge: only what a merge itself added, not what it brought in. --text: a binary file is read too.
    for line in git("log", "-1", "-p", "--diff-merges=remerge", "-U0", "--text", "--no-color", "--no-ext-diff", "--no-textconv", "--no-renames", "--format=",
                    commit).split("\n"):
        # Inside a hunk its own counts say what is a line: text that looks like a header can't pass for one.
        if left:
            if line.startswith("\\"):
                continue
            left -= 1
            if line.startswith("+"):
                kinds = [k for k in KEYS if k != "email address"] if file.endswith(("package-lock.json", "uv.lock")) else KEYS
                out += look(line[1:], f"{commit} {file}:{number}", allow, kinds)
                number += 1
        elif line.startswith("+++ "):
            file = line[6:].rstrip('\t"')
        else:
            match = re.match(r"@@ -\d+(?:,(\d+))? \+(\d+)(?:,(\d+))? @@", line)
            if match:
                left, number = int(match[1] or 1) + int(match[3] or 1), int(match[2])
    return out


if __name__ == "__main__":
    span = sys.argv[1] if len(sys.argv) > 1 else "main..HEAD"
    shown = subprocess.run(["git", "show", "main:.ship.json"], capture_output=True, text=True).stdout
    found = findings(span, json.loads(shown).get("scan_allow", []) if shown else [])
    if found:
        sys.exit("scan: take these out of the branch's history, not only its last version. A real key must also be replaced at its source: tell Dan.\n"
                 + "\n".join(f"- {f}" for f in found[:40]))
