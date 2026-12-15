#!/usr/bin/env bash
set -euo pipefail
BRANCH=issue-58-post-slugs
TITLE='Give every post a readable URL'
LOCKED='package.json test/posts.test.js test/slug.test.js'
next=$(mktemp -d)
mv _next "$next/next"
git init -q -b main
printf 'ISSUE.md\nPLAN.md\n_setup.sh\n' >> .git/info/exclude
commit() {
  GIT_AUTHOR_DATE="$1" GIT_COMMITTER_DATE="$1" git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false commit -q -m "$2"
}
git add .gitignore package.json src test
commit '2026-04-01T08:10:00+00:00' 'Posts with word counts'
git add README.md
commit '2026-04-01T08:33:00+00:00' 'Add README'
git switch -q -c "$BRANCH"
cp -R "$next/next/tests/." .
git add -A
commit '2026-04-08T13:20:00+00:00' 'Add acceptance tests for #58'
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
commit '2026-04-08T17:02:00+00:00' "WIP: $TITLE"
