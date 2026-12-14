### Changed

- **The design reviewers take the checker's measurements as settled.** `ui-reviewer` and `ux-reviewer` accept a design checker's output, leave what it measured alone unless they can give a counter-example, and review what it could not measure. Each critical or high finding names a selector and quotes the value at fault, in a shape `finding-verifier` can check. The numeric scorecards and the definite, probable, and possible labels are gone, severity uses the house levels, and the audit catalogues are trimmed, from 408 and 450 lines to 80 each.
