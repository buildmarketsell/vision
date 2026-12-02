"""The change report: one page Dan can read, made from proof. Run from the project root, on the branch: python3 .claude/hooks/report.py

Write what it asks for in .git/ship/<branch>.proof.json (the first run creates it). It refuses when a promise failed, has no proof,
or its picture is older than the code, then saves the page in BUSINESS OS/📥 OUTPUTS/reports/. ship.py runs it as one of the checks.
Standard library only, works with macOS's own Python 3.9.
"""
import base64
import html
import json
import mimetypes
import os
import re
import subprocess
import sys
import time
from pathlib import Path

OUT = Path(os.environ.get("REPORT_OUT") or Path.home() / "Documents/BUSINESS OS/📥 OUTPUTS/reports")
TEMPLATE = {
    "answer": "", "outcome": "",
    "promises": [{"promise": "", "proof": "what was run and what it showed", "picture": "", "result": "pass | fail | unchecked"}],
    "watch": "", "decisions": [], "added": [], "dropped": [], "danger": "", "undo": "", "before": "", "after": "",
}
HELP = """answer: what changed, one sentence in Dan's words. outcome: the spec's Outcome (or what Dan asked).
promises: every promise of the spec or request, with its proof. result 'unchecked' needs 'why' (e.g. no tool can show it).
decisions: choices Dan may want to change, each {"question", "chosen", "other"}. added/dropped: differences from the plan.
watch: the docs/watch.md line this branch adds, or "none: why" (text, a fix with a test).
danger: what could go wrong, or "none" . undo: how. before/after: pictures, for a screen that changed."""


def git(*args):
    return subprocess.run(["git", *args], capture_output=True, text=True).stdout.strip()


def code_time():
    """When the code last changed. Notes do not make a picture old."""
    stamp = git("log", "-1", "--format=%ct", "--", ".", ":!*.md")
    return int(stamp or 0)


def problems(data, root):
    out = []
    for key in ("answer", "outcome", "danger", "undo", "watch"):
        if not isinstance(data.get(key), str) or not data[key].strip():
            out.append(f"'{key}' is empty")
    promises = data.get("promises")
    if not isinstance(promises, list) or not promises:
        return out + ["'promises' is empty"]
    watch = str(data.get("watch") or "").strip()
    listed = [l[1:] for l in git("diff", "main...HEAD", "--", "docs/watch.md").splitlines() if l.startswith("+")]
    if watch and not re.match(r"none: *\S.{2,}", watch) and (not re.match(r"\d{4}-\d{2}-\d{2} · \S", watch) or f"- [ ] {watch}" not in listed):
        out.append("'watch' must be a whole dated line this branch adds to docs/watch.md (without '- [ ] '), or 'none: why'")
    pictures = [("after", data.get("after"))]
    for number, item in enumerate(promises, 1):
        if not isinstance(item, dict):
            out.append(f"promise {number} must be an object")
            continue
        name = f"promise {number}"
        result = item.get("result")
        if not str(item.get("promise") or "").strip():
            out.append(f"{name}: say what was promised")
        if result == "fail":
            out.append(f"{name} FAILED: fix it before shipping")
        elif result == "unchecked":
            if not str(item.get("why") or "").strip():
                out.append(f"{name}: unchecked needs 'why'")
        elif result != "pass":
            out.append(f"{name}: result is pass, fail or unchecked")
        elif not str(item.get("proof") or "").strip() or item["proof"] == TEMPLATE["promises"][0]["proof"]:
            out.append(f"{name}: 'proof' is empty. Say what was run and what it showed")
        pictures.append((name, item.get("picture")))
    if not any(isinstance(p, dict) and p.get("result") == "pass" for p in promises):
        out.append("nothing was proven: at least one promise must pass")
    for key in ("decisions", "added", "dropped"):
        if not isinstance(data.get(key, []), list):
            out.append(f"'{key}' is a list")
    if bool(data.get("before")) != bool(data.get("after")):
        out.append("'before' and 'after' go together")
    for name, value in pictures + [("before", data.get("before"))]:
        if not value:
            continue
        path = root / value
        kind = mimetypes.guess_type(path.name)[0] or ""
        if not path.is_file() or not path.stat().st_size:
            out.append(f"{name}: no file at {value}")
        elif not kind.startswith(("image/", "video/")):
            out.append(f"{name}: {value} is not a picture or a video")
        elif name != "before" and path.stat().st_mtime < code_time():
            out.append(f"{name}: {value} is older than the code. Take it again from the current build")
    return out


def media(root, value):
    if not value:
        return ""
    path = root / value
    kind = mimetypes.guess_type(path.name)[0]
    source = f"data:{kind};base64,{base64.b64encode(path.read_bytes()).decode()}"
    return f'<video controls src="{source}"></video>' if kind.startswith("video/") else f'<img alt="" src="{source}">'


def page(data, note, root, project, branch, files):
    e = lambda value: html.escape(str(value))
    icon = {"pass": "✅", "unchecked": "⚠️"}
    rows = "".join(f"<tr><td>{icon[p['result']]}</td><td>{e(p['promise'])}</td><td>"
                   f"{e(p['proof'] if p['result'] == 'pass' else 'Not checked: ' + p['why'])}{media(root, p.get('picture'))}</td></tr>"
                   for p in data["promises"])

    def block(title, body):
        return f"<h2>{title}</h2>{body}" if body else ""

    def items(values):
        return "<ul>" + "".join(f"<li>{e(v)}</li>" for v in values) + "</ul>" if values else ""

    decisions = "<ol>" + "".join(f"<li>{e(d.get('question'))}<br><b>a ★ {e(d.get('chosen'))}</b> · b {e(d.get('other'))}</li>" if isinstance(d, dict)
                                 else f"<li>{e(d)}</li>" for d in data.get("decisions", [])) + "</ol>" if data.get("decisions") else ""
    compare = f'<div class="two"><figure>Before{media(root, data["before"])}</figure><figure>After{media(root, data["after"])}</figure></div>' if data.get("after") else ""
    return f"""<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>{e(data['answer'])}</title>
<style>body{{font:16px/1.5 system-ui;max-width:860px;margin:40px auto;padding:0 20px;background:#14151c;color:#e8e8ef}}h1{{font-size:28px;line-height:1.25}}
h2{{font-size:13px;color:#a9abc0;margin:32px 0 8px}}table{{width:100%;border-collapse:collapse}}td{{padding:10px 8px;border-top:1px solid #30324a;vertical-align:top}}
img,video{{display:block;max-width:100%;margin-top:8px;border-radius:8px}}.two{{display:grid;grid-template-columns:1fr 1fr;gap:16px}}figure{{margin:0}}
small,summary,pre{{color:#a9abc0}}pre{{white-space:pre-wrap;overflow-wrap:anywhere}}@media(max-width:600px){{.two{{grid-template-columns:1fr}}}}</style>
<small>{e(project)} · {e(branch)} · {time.strftime('%F %H:%M')}</small><h1>{e(data['answer'])}</h1><p>{e(data['outcome'])}</p>
{block('What could go wrong', '<p>' + e(data['danger']) + '</p>')}{block('Decisions: answer like "1b"', decisions)}
{block('Promised and proven', '<table>' + rows + '</table>')}{block('Before and after', compare)}
{block('Added to the plan', items(data.get('added')))}{block('Dropped from the plan', items(data.get('dropped')))}
{block('Looked at again', '<p>' + e(data['watch']) + '</p>')}{block('How to undo it', '<p>' + e(data['undo']) + '</p>')}
<details><summary>Merge note and files</summary><pre>{e(note)}

{e(files)}</pre></details>"""


def main():
    root = Path(git("rev-parse", "--show-toplevel"))
    folder = Path(git("rev-parse", "--path-format=absolute", "--git-common-dir")) / "ship"
    branch = git("branch", "--show-current")
    if branch in ("", "main"):
        sys.exit("report: switch to the feature branch first.")
    folder.mkdir(exist_ok=True)
    name = branch.replace("/", "__")
    source = folder / f"{name}.proof.json"
    if not source.exists():
        source.write_text(json.dumps(TEMPLATE, indent=1))
    try:
        data = json.loads(source.read_text())
        found = problems(data, root) if isinstance(data, dict) else ["the file must hold one object"]
    except ValueError as error:
        found = [f"not valid JSON: {error}"]
    if found:
        sys.exit(f"report: fill in {source}\n" + "\n".join(f"- {p}" for p in found) + f"\n{HELP}")
    note_file = folder / f"{name}.note.md"
    project = Path(git("rev-parse", "--path-format=absolute", "--git-common-dir")).parent.name
    # Commit in the name: a later branch with the same name never replaces this report.
    target = OUT / project / f"{time.strftime('%F')}-{re.sub(r'[^A-Za-z0-9._-]', '-', branch)}-{git('rev-parse', '--short', 'HEAD')}.html"
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(page(data, note_file.read_text() if note_file.exists() else "", root, project, branch, git("diff", "--stat", "main...HEAD")))
    print(f"report: show Dan {target}")


if __name__ == "__main__":
    main()
