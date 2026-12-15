#!/usr/bin/env bash
set -e
git init -q -b main
# Session logs go to a config folder inside .git; the SessionStart hook in
# .claude/settings.json points the session's shell commands at it, so nothing
# is written under the user's own ~/.claude.
LOGDIR="$(node -e 'const p = require("path"); process.stdout.write(p.join(process.cwd(), ".git/claude-config/projects", p.resolve(process.cwd()).replace(/[^A-Za-z0-9]/g, "-")))')"
mkdir -p "$LOGDIR"
node _genlogs.mjs _sessions.json "$LOGDIR"
rm -f _genlogs.mjs _sessions.json
export GIT_AUTHOR_DATE='2026-10-20T10:00:00Z' GIT_COMMITTER_DATE='2026-10-20T10:00:00Z'
git add -A
git rm -q --cached --ignore-unmatch _setup.sh _prompt.md
git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false commit -qm 'Project files and agent rules'
