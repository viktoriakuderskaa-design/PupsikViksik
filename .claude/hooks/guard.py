#!/usr/bin/env python3
"""Ask for confirmation before anything touches paths outside the project folder."""
import json, os, re, sys

data = json.load(sys.stdin)
tool = data.get("tool_name", "")
inp = data.get("tool_input", {}) or {}
root = os.path.realpath(os.environ.get("CLAUDE_PROJECT_DIR") or data.get("cwd") or os.getcwd())


def outside(path: str) -> bool:
    p = os.path.realpath(os.path.expanduser(path))
    return not (p == root or p.startswith(root + os.sep))


def ask(reason: str):
    print(json.dumps({"hookSpecificOutput": {
        "hookEventName": "PreToolUse",
        "permissionDecision": "ask",
        "permissionDecisionReason": reason}}))
    sys.exit(0)


if tool in ("Edit", "Write", "MultiEdit", "NotebookEdit"):
    path = inp.get("file_path") or inp.get("notebook_path") or ""
    if path and outside(path):
        ask(f"Зміна файлу поза проєктом: {path}")

elif tool == "Bash":
    cmd = inp.get("command", "")
    risky = re.search(r"\b(sudo|brew|launchctl|defaults\s+write|chmod|chown|crontab)\b|npm\s+(i|install)\s+-g|pip3?\s+install(?!.*venv)", cmd)
    if risky:
        ask(f"Команда може змінити систему: {cmd}")
    for tok in re.findall(r"(?:(?<=^)|(?<=[\s'\"=>]))(?:~|/)[^\s'\";|&><]*", cmd):
        if tok.startswith(("/dev/null", "/tmp")) or tok == "/":
            continue
        if tok.startswith(("~", "/")) and outside(tok):
            ask(f"Команда звертається до шляху поза проєктом: {tok}")
sys.exit(0)
