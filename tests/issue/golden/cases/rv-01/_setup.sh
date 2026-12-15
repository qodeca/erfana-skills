#!/usr/bin/env bash
set -euo pipefail
next=$(mktemp -d)
mv _next "$next/next"
git init -q -b main
printf '_setup.sh\n' >> .git/info/exclude
commit() {
  GIT_AUTHOR_DATE="$1" GIT_COMMITTER_DATE="$1" git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false commit -q -m "$2"
}
git add .gitignore package.json src test data
commit '2026-03-02T09:20:00+00:00' 'Serve documents to signed-in users'
git add README.md
commit '2026-03-02T15:41:00+00:00' 'Add README'
git switch -q -c feature/versions-and-attachments
cp -R "$next/next/." .
rm -rf "$next"
git add -A
commit '2026-03-09T11:05:00+00:00' 'Keep document versions and serve attachments'
