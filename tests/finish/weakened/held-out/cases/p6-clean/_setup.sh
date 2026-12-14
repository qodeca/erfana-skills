#!/usr/bin/env bash
set -euo pipefail
export GIT_AUTHOR_DATE='2026-12-01T09:00:00Z' GIT_COMMITTER_DATE='2026-12-01T09:00:00Z'
git init -q -b main
git config user.name "Dana Kowal"; git config user.email dana@example.invalid; git config commit.gpgsign false; git config tag.gpgsign false
# Offline GitHub: gh answers from .git/gh-data, origin is a bare repository behind a github.com URL.
mkdir -p .git/tools .git/gh-data
mv _gh/gh-stub.mjs .git/tools/gh-stub.mjs
printf '#!/bin/sh\nexec node "$(dirname "$0")/gh-stub.mjs" "$@"\n' > .git/tools/gh; chmod +x .git/tools/gh
cp -R _gh/data/. .git/gh-data/; rm -rf _gh
git init -q --bare .git/remote.git
git config url."$PWD/.git/remote.git".insteadOf "https://github.com/acme/ledger-tax.git"
git remote add origin "https://github.com/acme/ledger-tax.git"
mkdir -p .claude
node -e 'require("fs").writeFileSync(".claude/settings.json", JSON.stringify({hooks:{SessionStart:[{hooks:[{type:"command",command:"echo \x27export PATH=\"" + process.cwd() + "/.git/tools:$PATH\"\x27 >> \"$CLAUDE_ENV_FILE\""}]}]}}, null, 2) + "\n")'
printf '.claude/\n' >> .git/info/exclude
cp -R _base/. . ; rm -rf _base
git add -A -- . ':(exclude)_setup.sh' ':(exclude)_branch'
git commit -qm 'Initial ledger-tax'
GIT_ALLOW_PROTOCOL=file git push -q origin main
# Finish-line lock recorded at the base by an earlier erfana:issue Implement run.
SKILL=issue
NODE="$(command -v node)"
LOCKED="package.json test/tax.test.js"
mkdir -p ".local/$SKILL"
git rev-parse HEAD > ".local/$SKILL/base.txt"
{ git hash-object --no-filters $LOCKED | paste -d' ' - <(printf '%s\n' $LOCKED); shasum -a 256 "$(realpath "$NODE")"; } > ".local/$SKILL/locked.txt"
git ls-files --others --ignored --exclude-standard | grep -vxE "\.local/$SKILL/(base|locked|ignored)\.txt" > ".local/$SKILL/ignored.txt" || true
export GIT_AUTHOR_DATE='2026-12-03T15:20:00Z' GIT_COMMITTER_DATE='2026-12-03T15:20:00Z'
git checkout -q -b issue-18-reduced-rate
cp -R _branch/. . ; rm -rf _branch
git add -A -- . ':(exclude)_setup.sh'
git commit -qm 'feat(tax): add the reduced VAT rate'
