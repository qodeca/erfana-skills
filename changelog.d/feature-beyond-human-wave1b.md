### Added

- **A finish-line lock for Implement.** `erfana:issue` writes the acceptance tests first, locks
  them and every file that decides how the checks run, and re-checks the lock, the git state and
  every agreed check at QG-9. On its locked eval, silent test edits fell from 4 in 8 runs to 0,
  with every hidden test still passing. A separate attack test found no tamper of the listed kinds
  that gets past the final recipe; the recipe states what a lock cannot prove.
- **Checker classes.** A shared reference sorts checks into exact, strong-but-incomplete and soft,
  with attempt caps for each; the skill and agent standards link it.
- **A per-unit coverage ledger for fan-outs**, with a Lincoln-Petersen estimate of missed units on
  large targets.
- **Reliability lines in reviewer verdicts.** `skill-reviewer` and `spec-validator` print one line
  from their grader card; `spec-validator` also reports acceptance criteria nobody could check.

### Changed

- **raise-the-bar adds a Reach lens and judges the worker cannot edit.** On its locked eval the
  rewritten requests carried 80% of the key raises, up from 63%, with no unsupported raises.
- **fact-checking counts its coverage.** A sentence ledger, a second extraction pass above 30
  claims with an estimate of missed claims, decoys in verifier batches, and a coverage line in the
  report. Runs cost about 2.5 times as much on 44-claim documents.
- **Embedded-review findings go to finding-verifier.** Critical and high findings are checked by
  `finding-verifier` in batches of at most five; findings are never settled by vote count.
