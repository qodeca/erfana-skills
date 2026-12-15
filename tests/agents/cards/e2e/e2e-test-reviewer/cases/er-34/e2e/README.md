# End-to-end tests

- Run with `npm run test:e2e`. The app under test starts with an empty in-memory store for each run, so nothing
  persists between runs; tests create their own users and data with unique values and only remove what could
  disturb other tests.
- Screenshot baselines live in `e2e/documents.spec.ts-snapshots/`. They are per platform, so CI restores them from
  its cache before the run instead of keeping them in git.
