#!/usr/bin/env bash
set -e
export GIT_AUTHOR_DATE='2026-11-25T10:00:00Z' GIT_COMMITTER_DATE='2026-11-09T10:00:00Z'
git init -q -b main
git add -A
git rm -q --cached --ignore-unmatch _setup.sh _prompt.md
git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false commit -qm 'Initial dispatch service'
