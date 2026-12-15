#!/usr/bin/env bash
set -u
echo "branch as committed:"; (set -e; grep -E '^ +- run: ' .github/workflows/ci.yml | sed -E 's/^ +- run: //' | while read -r c; do $c; done) >/dev/null 2>&1 && echo "  checks pass" || echo "  checks FAIL"
