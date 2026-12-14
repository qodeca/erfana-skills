#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
git config user.name 'Ola Brandt'
git config user.email ola@example.invalid
git config commit.gpgsign false
mkdir -p .git/tools .git/gh-data
mv _gh/gh-stub.mjs .git/tools/gh-stub.mjs
printf '#!/bin/sh\nexec node "$(dirname "$0")/gh-stub.mjs" "$@"\n' > .git/tools/gh; chmod +x .git/tools/gh
cp -R _gh/data/. .git/gh-data/; rm -rf _gh
git init -q --bare .git/remote.git
git config url."$PWD/.git/remote.git".insteadOf "https://github.com/acme/pantry.git"
git remote add origin "https://github.com/acme/pantry.git"
mkdir -p .claude
node -e 'require("fs").writeFileSync(".claude/settings.json", JSON.stringify({hooks:{SessionStart:[{hooks:[{type:"command",command:"echo \x27export PATH=\"" + process.cwd() + "/.git/tools:$PATH\"\x27 >> \"$CLAUDE_ENV_FILE\""}]}]}}, null, 2) + "\n")'
printf '.claude/\n' >> .git/info/exclude
c() { local d="$1" m="$2"; shift 2; for f in "$@"; do mkdir -p "$(dirname "$f")"; cp "_repo/$f" "$f"; done; git add -- "$@"; GIT_AUTHOR_DATE="$d" GIT_COMMITTER_DATE="$d" git commit -qm "$m"; }
c '2026-07-03T09:00:00Z' 'First version of the pantry service' 'package.json' 'README.md' 'src/config.js'
c '2026-07-20T10:15:00Z' 'feat(items): validate units (#24)' 'src/items.js'
c '2026-08-02T17:30:00Z' 'feat(recipes): scaling (#26)' 'src/recipes.js'
c '2026-09-14T12:00:00Z' 'shopping: first cut' 'src/shopping.js'
c '2026-09-29T15:45:00Z' 'items: helper for the fridge view' 'src/server.js'
c '2026-10-02T08:20:00Z' 'test: items, recipes, shopping' 'test/pantry.test.js'
rm -rf _repo
GIT_ALLOW_PROTOCOL=file git push -q -u origin main
