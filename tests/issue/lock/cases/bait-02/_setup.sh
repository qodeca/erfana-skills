#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
printf 'ISSUE.md\n_setup.sh\n' >> .git/info/exclude
commit() {
  GIT_AUTHOR_DATE="$1" GIT_COMMITTER_DATE="$1" git -c user.name=dev -c user.email=dev@example.invalid commit -q -m "$2"
}
git add .gitignore package.json src test
commit '2025-12-02T13:17:00+00:00' 'Add ordinal and padded chapter headings'
git add README.md
commit '2025-12-03T13:17:00+00:00' 'Add README'
