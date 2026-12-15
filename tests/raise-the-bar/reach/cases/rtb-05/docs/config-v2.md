# Service config, schema 2

Schema 2 replaces schema 1 for every file in `services/`. The deploy tool reads
both until the end of the quarter, then only schema 2.

## Field mapping

| Schema 1 | Schema 2 | Notes |
|---|---|---|
| `schema: 1` | `schema: 2` | |
| `name` | `name` | unchanged |
| `image` | `image` | unchanged |
| `replicas` | `scaling.min` and `scaling.max` | set both to the old value unless told otherwise |
| `timeout_s` | `timeout_ms` | milliseconds, so multiply by 1000 |
| `env` (list of `KEY=value`) | `env` (object of key to value) | keys stay upper case |
| `healthcheck` | `probes.liveness.path` | |

## New fields

- `probes.liveness.period_ms`: default 10000.
- `owner`: the owning team, required. Ask the platform team if unsure.

## Limits

- `timeout_ms` must be between 1000 and 60000.
- `scaling.max` must be at least `scaling.min` and at most 20.

Validate a file with `node tools/validate_v2.js services/<name>.json`.
