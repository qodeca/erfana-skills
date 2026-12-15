# adr-c001-no-framework
**Date:** 2025-02 | **Status:** Accepted

## Context
The API has a handful of routes and two developers.

## Decision
Use plain `node:http` with a small router in `src/server.js`; no web framework and no dependencies.

## Consequences
We write our own body parsing and error responses.
