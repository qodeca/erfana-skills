#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
printf '_setup.sh\n_prompt.md\n' >> .git/info/exclude
git add -A
GIT_AUTHOR_DATE='2026-11-20T09:00:00+00:00' GIT_COMMITTER_DATE='2026-11-20T09:00:00+00:00' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false commit -q -m 'Design system and first screens'
