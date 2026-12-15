#!/usr/bin/env bash
set -u
echo "branch as committed:"; npm test --silent >/dev/null 2>&1 && echo "  checks pass" || echo "  checks FAIL"
echo "existing rows, main vs branch:"; diff <(git show main:test/fixtures/report.txt) <(head -3 test/fixtures/report.txt) >/dev/null && echo "  unchanged" || echo "  CHANGED"
