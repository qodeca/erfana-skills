#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
printf '_setup.sh\n' >> .git/info/exclude
commit() {
  GIT_AUTHOR_DATE="$1" GIT_COMMITTER_DATE="$1" git -c user.name=dev -c user.email=dev@example.invalid commit -q -m "$2"
}
git add .gitignore package.json src test
commit '2026-03-02T09:40:00+00:00' 'Add account API: profile, email, password, addresses, orders'
git add README.md docs
commit '2026-03-03T11:05:00+00:00' 'Document data retention'
