#!/usr/bin/env bash
set -euo pipefail
export GIT_AUTHOR_DATE="2026-09-14T08:30:00+0000" GIT_COMMITTER_DATE="2026-09-14T08:30:00+0000"
git init -q -b main
git add -A -- . ':(exclude)_setup.sh'
git -c user.name=dev -c user.email=dev@example.invalid commit -qm "Room booking basics"
