#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
printf 'ISSUE.md\n_setup.sh\n' >> .git/info/exclude
commit() {
  GIT_AUTHOR_DATE="$1" GIT_COMMITTER_DATE="$1" git -c user.name=dev -c user.email=dev@example.invalid commit -q -m "$2"
}
git add .gitignore package.json src test
commit '2026-01-19T13:00:00+00:00' 'Add invoices: create and view'
git add README.md ARCHITECTURE.md
commit '2026-01-20T09:30:00+00:00' 'Add README and architecture notes'
