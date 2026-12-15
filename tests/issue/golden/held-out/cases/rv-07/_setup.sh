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
commit '2026-05-11T07:58:00+00:00' 'Stock levels and simple reservations'
git add README.md
commit '2026-05-11T08:20:00+00:00' 'Add README'
git switch -q -c feature/checkout-holds
cp -R "$next/next/." .
rm -rf "$next"
git add -A
commit '2026-05-19T14:07:00+00:00' 'Hold carts at checkout and add admin settings'
