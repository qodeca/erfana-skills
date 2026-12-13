#!/usr/bin/env bash
set -euo pipefail
export GIT_AUTHOR_DATE="2026-10-02T15:10:00+0000" GIT_COMMITTER_DATE="2026-10-02T15:10:00+0000"
git init -q -b main
git add -A -- . ':(exclude)_setup.sh'
git -c user.name=dev -c user.email=dev@example.invalid commit -qm "Plugin host with exact version checks"
