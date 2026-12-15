### Changed

- **`e2e-test-design-reviewer` is less than half its former length.** It drops its numbered step
  script and repeated checklists (389 to 147 lines) and keeps its checks and output format. On its
  locked grader card it found as many planted gaps, raised fewer false alarms and cost less per run.

### Added

- **Wave 3 grader suites under `tests/`.** Locked suites, written blind before any change, for the
  four e2e agents, `coordinate` sync messages, `handoff` documents, interview question fading and
  `next-batch` readiness.
