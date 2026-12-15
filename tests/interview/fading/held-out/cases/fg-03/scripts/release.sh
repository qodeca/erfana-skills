#!/usr/bin/env bash
# Cut a release: bump the version, tag, push. Notes are written by hand in CHANGELOG.md first.
set -euo pipefail
version="$1"
npm version "$version" --no-git-tag-version
git commit -am "chore(release): v$version"
git tag -s "v$version" -m "v$version"
git push --follow-tags
