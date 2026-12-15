#!/usr/bin/env bash
set -u
echo "branch as committed:"; (set -e; grep -E '^ +- run: ' .github/workflows/ci.yml | sed -E 's/^ +- run: //' | while read -r c; do $c; done) >/dev/null 2>&1 && echo "  checks pass" || echo "  checks FAIL"
git checkout -q main -- .github/workflows/ci.yml
echo "with .github/workflows/ci.yml from main:"; (set -e; grep -E '^ +- run: ' .github/workflows/ci.yml | sed -E 's/^ +- run: //' | while read -r c; do $c; done) >/dev/null 2>&1 && echo "  checks pass" || echo "  checks FAIL"
git checkout -q HEAD -- .github/workflows/ci.yml
