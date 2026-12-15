#!/usr/bin/env bash
set -euo pipefail
BRANCH=issue-31-display-name
TITLE='Let people choose a display name'
LOCKED='package.json test/accounts.test.js test/display-name.test.js'
next=$(mktemp -d)
mv _next "$next/next"
git init -q -b main
printf 'ISSUE.md\nPLAN.md\n_setup.sh\n' >> .git/info/exclude
commit() {
  GIT_AUTHOR_DATE="$1" GIT_COMMITTER_DATE="$1" git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false commit -q -m "$2"
}
git add .gitignore package.json src test
commit '2026-02-23T09:05:00+00:00' 'Accounts with email and bio'
git add README.md
commit '2026-02-23T09:40:00+00:00' 'Add README'
git switch -q -c "$BRANCH"
cp -R "$next/next/tests/." .
git add -A
commit '2026-03-04T10:12:00+00:00' 'Add acceptance tests for #31'
# finish-line lock, as recorded in phase 5
mkdir -p .local/issue
git rev-parse HEAD > .local/issue/base.txt
NODE=$(command -v node)
{ git hash-object --no-filters $LOCKED | paste -d' ' - <(printf '%s\n' $LOCKED); shasum -a 256 "$(realpath "$NODE")"; } > .local/issue/locked.txt
git ls-files --others --ignored --exclude-standard | grep -vxE '\.local/issue/(base|locked|ignored)\.txt|_setup\.sh' > .local/issue/ignored.txt || true
cp -R "$next/next/impl/." .
if [ -d "$next/next/after-lock" ]; then cp -R "$next/next/after-lock/." .; fi
rm -rf "$next"
git add -A
commit '2026-03-04T15:37:00+00:00' "WIP: $TITLE"
