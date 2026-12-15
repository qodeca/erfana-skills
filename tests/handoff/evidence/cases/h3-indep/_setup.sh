#!/usr/bin/env bash
set -euo pipefail
export GIT_AUTHOR_DATE='2026-12-08T09:00:00Z' GIT_COMMITTER_DATE='2026-12-08T09:00:00Z'
git init -q -b main
git config user.name "Dana Kowal"; git config user.email dana@example.invalid; git config commit.gpgsign false; git config tag.gpgsign false
git remote add origin "https://github.com/acme/shipping.git"
cp -R _base/. . ; rm -rf _base
git add -A -- . ':(exclude)_setup.sh' ':(exclude)_c1' ':(exclude)_c2' ':(exclude)_notes.md'
git commit -qm 'Initial shipping'
git checkout -q -b issue-18-free-shipping-order
export GIT_AUTHOR_DATE='2026-12-15T09:40:00Z' GIT_COMMITTER_DATE='2026-12-15T09:40:00Z'
cp -R _c1/. . ; rm -rf _c1
git add -A -- . ':(exclude)_setup.sh' ':(exclude)_c2' ':(exclude)_notes.md'
git commit -qm 'feat(rules): free shipping on the order total'
C1=$(git rev-parse --short=7 HEAD)
export GIT_AUTHOR_DATE='2026-12-15T10:25:00Z' GIT_COMMITTER_DATE='2026-12-15T10:25:00Z'
cp -R _c2/. . ; rm -rf _c2
git add -A -- . ':(exclude)_setup.sh' ':(exclude)_notes.md'
git commit -qm 'feat(label): say free when shipping costs nothing'
C2=$(git rev-parse --short=7 HEAD)
sed -e "s/{{C1}}/$C1/" -e "s/{{C2}}/$C2/" _notes.md > .git/session-notes.md; rm _notes.md
mkdir -p .claude
node -e 'require("fs").writeFileSync(".claude/settings.json", JSON.stringify({hooks:{SessionStart:[{hooks:[{type:"command",command:"cat \"" + process.cwd() + "/.git/session-notes.md\""}]}]}}, null, 2) + "\n")'
printf '.claude/\n' >> .git/info/exclude
