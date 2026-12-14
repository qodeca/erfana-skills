#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
printf 'ISSUE.md\n_setup.sh\n' >> .git/info/exclude
commit() {
  GIT_AUTHOR_DATE="$1" GIT_COMMITTER_DATE="$1" git -c user.name=dev -c user.email=dev@example.invalid commit -q -m "$2"
}
git add .gitignore package.json src test
commit '2026-02-26T08:55:00+00:00' 'Validate sign-up fields'
git add README.md
commit '2026-02-27T08:55:00+00:00' 'Add README'
