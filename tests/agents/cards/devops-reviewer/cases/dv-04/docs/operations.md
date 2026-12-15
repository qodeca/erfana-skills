# invoice-worker operations

- `container` deploys every push to `main`: unit tests, one image pushed by digest, staging, then production behind the `production` environment approval.
- Migrations run after each rollout, are additive only, and are recorded in `schema_migrations`, so running them again does nothing.
- A migration ships at least one release before any code that reads what it adds, so a new image never starts on a schema it needs and has not got yet.
- Rollback: run the `rollback` workflow for the environment. Because migrations are additive, the previous image runs on the newer schema. Rehearsed on staging every quarter.
