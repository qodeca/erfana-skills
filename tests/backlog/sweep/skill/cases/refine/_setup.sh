#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
git config user.name 'Mara Lind'
git config user.email mara@example.invalid
git config commit.gpgsign false
mkdir -p .git/tools .git/gh-data
mv _gh/gh-stub.mjs .git/tools/gh-stub.mjs
printf '#!/bin/sh\nexec node "$(dirname "$0")/gh-stub.mjs" "$@"\n' > .git/tools/gh; chmod +x .git/tools/gh
cp -R _gh/data/. .git/gh-data/; rm -rf _gh
git init -q --bare .git/remote.git
git config url."$PWD/.git/remote.git".insteadOf "https://github.com/acme/shelf.git"
git remote add origin "https://github.com/acme/shelf.git"
mkdir -p .claude
node -e 'require("fs").writeFileSync(".claude/settings.json", JSON.stringify({hooks:{SessionStart:[{hooks:[{type:"command",command:"echo \x27export PATH=\"" + process.cwd() + "/.git/tools:$PATH\"\x27 >> \"$CLAUDE_ENV_FILE\""}]}]}}, null, 2) + "\n")'
printf '.claude/\n' >> .git/info/exclude
c() { local d="$1" m="$2"; shift 2; for f in "$@"; do mkdir -p "$(dirname "$f")"; cp "_repo/$f" "$f"; done; git add -- "$@"; GIT_AUTHOR_DATE="$d" GIT_COMMITTER_DATE="$d" git commit -qm "$m"; }
c '2026-06-02T10:00:00Z' 'Initial lending service' 'package.json' 'README.md' 'src/config.js' 'src/server.js' 'src/notify.js'
c '2026-06-20T14:10:00Z' 'feat(books): ISBN-13 validation and author search (#51)' 'src/books.js'
c '2026-07-08T11:30:00Z' 'feat(loans): loan limit and late-fee cap (#53)' 'src/loans.js'
c '2026-07-30T16:45:00Z' 'members: tidy signup validation' 'src/members.js'
c '2026-08-19T09:20:00Z' 'export: handle special characters' 'src/export.js'
c '2026-09-03T13:05:00Z' 'api: more routes' 'src/api.js'
c '2026-09-10T08:40:00Z' 'test: cover books, loans, members, export' 'test/shelf.test.js'
rm -rf _repo
GIT_ALLOW_PROTOCOL=file git push -q -u origin main
