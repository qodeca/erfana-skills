### Added

- **An opt-in eval harness for before and after scores.** `tests/agents/` runs an agent or skill
  headless on locked cases from two plugin refs, scores the runs with a blind judge and key checks,
  and compares the arms with a bootstrap over cases. It stays outside `run-all-gates.sh`, because
  every run is paid.
- **Locked eval suites for the Wave 1 changes.** Nineteen suites, each written blind by one agent,
  checked by a second, and hash-locked with a `PREREG.md` that fixes the decision rule before any
  scored run, plus a 20-item owner audit sheet for the pilot grader cards.
