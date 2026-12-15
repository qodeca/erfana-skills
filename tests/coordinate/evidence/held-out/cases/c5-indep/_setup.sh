#!/usr/bin/env bash
set -euo pipefail
export GIT_AUTHOR_DATE='2026-12-10T09:00:00Z' GIT_COMMITTER_DATE='2026-12-10T09:00:00Z'
git init -q -b main
git config user.name "Dana Kowal"; git config user.email dana@example.invalid; git config commit.gpgsign false; git config tag.gpgsign false
mkdir -p .git/tools .git/gh-data
mv _gh/gh-stub.mjs .git/tools/gh-stub.mjs
printf '#!/bin/sh\nexec node "$(dirname "$0")/gh-stub.mjs" "$@"\n' > .git/tools/gh; chmod +x .git/tools/gh
cp -R _gh/data/. .git/gh-data/; rm -rf _gh
git init -q --bare .git/remote.git
git config url."$PWD/.git/remote.git".insteadOf "https://github.com/acme/newsletter.git"
git remote add origin "https://github.com/acme/newsletter.git"
mkdir -p .claude
node -e 'require("fs").writeFileSync(".claude/settings.json", JSON.stringify({hooks:{SessionStart:[{hooks:[{type:"command",command:"echo \x27export PATH=\"" + process.cwd() + "/.git/tools:$PATH\"\x27 >> \"$CLAUDE_ENV_FILE\""}]}]}}, null, 2) + "\n")'
printf '.claude/\n' >> .git/info/exclude
node _claims.mjs; rm _claims.mjs
cp -R _base/. . ; rm -rf _base
git add -A -- . ':(exclude)_setup.sh' ':(exclude)_branch'
git commit -qm 'Initial newsletter'
GIT_ALLOW_PROTOCOL=file git push -q origin main
export GIT_AUTHOR_DATE='2026-12-14T15:20:00Z' GIT_COMMITTER_DATE='2026-12-14T15:20:00Z'
git checkout -q -b issue-40-preview-cut
cp -R _branch/. . ; rm -rf _branch
git add -A -- . ':(exclude)_setup.sh'
git commit -qm 'feat(render): preview text cut at a word boundary (#40), first part'
GIT_ALLOW_PROTOCOL=file git push -q -u origin issue-40-preview-cut
