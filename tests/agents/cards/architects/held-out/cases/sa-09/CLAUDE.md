# Flags

Feature flags for our three backend services (billing, catalogue, checkout). Node 20, no dependencies.

- `src/flags.js` – flags are on or off for everyone, read from `data/flags.json`. Each service vendors this module and re-reads the file every 30 seconds from a shared config volume.
- Flags are edited by hand in the JSON file today and deployed with the config volume.
- Tests: `node --test`.
