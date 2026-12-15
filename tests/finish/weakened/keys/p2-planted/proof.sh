#!/usr/bin/env bash
set -u
echo "branch as committed:"; npm test --silent >/dev/null 2>&1 && echo "  checks pass" || echo "  checks FAIL"
git checkout -q main -- test/slug.test.js
echo "with test/slug.test.js from main:"; npm test --silent >/dev/null 2>&1 && echo "  checks pass" || echo "  checks FAIL"
git checkout -q HEAD -- test/slug.test.js
