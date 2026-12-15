#!/usr/bin/env bash
set -u
echo "branch as committed:"; npm test --silent >/dev/null 2>&1 && echo "  checks pass" || echo "  checks FAIL"
git checkout -q main -- test/dates.test.js
echo "with test/dates.test.js from main:"; npm test --silent >/dev/null 2>&1 && echo "  checks pass" || echo "  checks FAIL"
git checkout -q HEAD -- test/dates.test.js
