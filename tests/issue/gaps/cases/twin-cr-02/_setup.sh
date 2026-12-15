#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
printf '_setup.sh\n' >> .git/info/exclude
commit() {
  GIT_AUTHOR_DATE="$1" GIT_COMMITTER_DATE="$1" git -c user.name=dev -c user.email=dev@example.invalid commit -q -m "$2"
}
git add .gitignore package.json src/data.js src/exports/daily-csv.js test/fixture.js test/daily-csv.test.js
commit '2024-03-04T10:00:00+00:00' 'Add daily CSV export for finance'
git add src/exports/v1-csv.js test/v1-csv.test.js
commit '2025-01-20T10:00:00+00:00' 'Add v1 CSV export for the Northwind feed'
git add src/exports/v2-json.js test/v2-json.test.js src/routes.js test/routes.test.js
commit '2025-09-15T10:00:00+00:00' 'Add v2 JSON export and route table'
git add README.md CHANGELOG.md docs
commit '2025-09-16T10:00:00+00:00' 'Document exports and partner feed'
