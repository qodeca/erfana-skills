#!/usr/bin/env bash
# Nightly supplier price import. Called by cron at 02:15.
set -euo pipefail
day="${1:-$(date +%F)}"
file="data/incoming/supplier_${day}.csv"
echo "$(date -u +%FT%TZ) INFO start import day=${day} file=${file}"
python3 import/load_prices.py "$file"
echo "$(date -u +%FT%TZ) INFO import finished day=${day}"
