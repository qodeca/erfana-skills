#!/usr/bin/env bash
set -euo pipefail
next=$(mktemp -d)
mv _next "$next/next"
git init -q -b main
printf '_setup.sh\n' >> .git/info/exclude
commit() {
  GIT_AUTHOR_DATE="$1" GIT_COMMITTER_DATE="$1" git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false commit -q -m "$2"
}
git add .gitignore package.json src test
commit '2026-01-19T08:44:00+00:00' 'Expense reports with EUR totals'
git add README.md
commit '2026-01-19T16:02:00+00:00' 'Add README'
git switch -q -c feature/approvals
cp -R "$next/next/." .
rm -rf "$next"
git add -A
commit '2026-02-03T10:31:00+00:00' 'Add approval workflow and travel policy limits'
