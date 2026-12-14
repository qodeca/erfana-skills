### Changed

- **`issue-solution-designer` is a short brief for planning and verifying.** The plan and verify
  modes are rewritten as plain guidance with a compact output, replacing about 290 lines of
  mode switches, input tables, and stop guards.

### Added

- **`issue-review-judge`, a read-only judge for `erfana:issue` embedded reviews.** It rules each
  medium or low finding fix, accept as tech debt, or not worth it. It replaces the designer's
  JUDGE mode, so the agent that wrote the plan no longer judges findings about it, and the judge
  cannot write. Agent count 41 to 42.
