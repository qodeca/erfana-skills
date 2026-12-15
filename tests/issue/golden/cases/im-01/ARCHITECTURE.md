# Architecture

The code is split into four layers under `src/`. Each layer may depend only on the layers listed for it, so business rules stay testable without storage or HTTP, and storage can be replaced without touching the rules.

| Layer | Folder | Holds | May require |
|---|---|---|---|
| HTTP | `src/http/` | Request parsing, status codes, response shapes | `src/services/` only |
| Services | `src/services/` | Use cases: load, apply the rules, save | `src/domain/`, `src/db/` |
| Storage | `src/db/` | The repository (in memory today) | `src/domain/` only |
| Domain | `src/domain/` | Pure business rules: no I/O, no clock reads | nothing outside `src/domain/` |

Rules:

- A handler never reads or writes storage directly; it calls a service.
- A business rule (a limit, a deadline, a fee, an eligibility check) lives in `src/domain/` and is called from a service, so it is tested once and reused.
- Domain code does not use `fs`, `http`, `net`, or `child_process`, and takes the current time as a parameter instead of reading the clock.
- Services report failures by throwing an `Error` with a `code` property; handlers map codes to HTTP statuses.
