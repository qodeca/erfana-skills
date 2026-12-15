# adr-c001-node-builtin-test-runner
**Date:** 2024-06 | **Status:** Accepted

## Context
Mocha and its plugins were the only dependencies left.

## Decision
Use `node --test` and `node:assert` for all tests.

## Consequences
No test dependencies. Mocks are written by hand.
