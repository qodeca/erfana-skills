### Added

- **Wave 2 changes have locked blind tests.** 40 new test suites under `tests/` measure agents,
  skills, and hooks against today's version. Each has answer keys, held-out cases, a decision rule
  written before any run, and an early stop rule, all protected by a hash lock.

### Fixed

- **A test metric that prints nothing now counts as missing.** `tests/agents/score.mjs` read an
  empty metric output as 0, which could look like a perfect score.
