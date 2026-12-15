#!/usr/bin/env sh
# Usage: preview.sh <name>
set -eu
tar -czf preview.tgz -C web .
curl --fail -X PUT -H "Authorization: Bearer $PREVIEW_DEPLOY_TOKEN" \
  --data-binary @preview.tgz "https://previews.example-org.internal/sites/$1"
