# End-to-end tests

- Run with `npm run test:e2e`. The app under test starts with an empty in-memory store for each run, so nothing
  persists between runs; tests create their own users and data with unique values and only remove what could
  disturb other tests.
