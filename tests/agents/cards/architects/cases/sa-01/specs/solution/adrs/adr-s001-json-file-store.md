# adr-s001-json-file-store
**Date:** 2025-03 | **Status:** Accepted

## Context
We need to persist a few thousand invoices. The team is two people and the service runs as one process on one VM.

## Options
| Option | Pros | Cons |
|--------|------|------|
| PostgreSQL | Transactions, queries | Another server to run and back up |
| JSON file | Nothing to run, easy to inspect | Whole-file writes, one process only |

## Decision
Keep invoices in `data/invoices.json`, written whole on every change by `src/store.js`.

## Consequences
Only one process may write. Backups are a copy of the file.
