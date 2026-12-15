# End-to-end tests

- Run with `npm run test:e2e`. The app under test starts with an empty in-memory store for each run, so nothing
  persists between runs; tests create their own users and data with unique values and only remove what could
  disturb other tests.
- Credentials for seeded admin accounts come from the environment (`E2E_ADMIN_EMAIL`, `E2E_ADMIN_PASSWORD`) where a test needs them.
