# projects-worker

Background jobs for the projects service. Jobs are configured with intervals such as `15m`, `2h` or `1d`; intervals are whole minutes.

## Exports

`createArchive(projectId, name)` packs a project's `data/<id>/` folder into `exports/<name>.tar.gz`; the name comes from the export dialog. `planExport({ projectId, every, hook })` repeats an export, and `runDue()` runs the exports that are due. After each run only the newest `keep` archives of the project (default 7) are kept; `pruneArchives(projectId, keep)` does the same by hand.

## Webhooks

`deliver(url, event, options)` posts an event with an `x-signature` header (HMAC-SHA256 of the body). It makes up to `retries + 1` attempts (default `retries` 3) with exponential backoff, and does not retry a 4xx answer other than 429.

Run the tests with `npm test`.
