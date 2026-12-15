# Preregistration - test-writer mutation score

## Claim

A change to `erfana:test-writer` makes the unit tests it writes catch more realistic bugs (a higher mutation score) without making them fail more often on correct code.

## Arms

- Before: the plugin at git ref `e08b639` on `develop`.
- After: the plugin on the branch that carries the change.
- Same suite, same task text per case, same model `claude-opus-5-5`, run as the agent `erfana:test-writer` (`suite.json`).

## Primary outcome

Mean mutation score over the scored tune runs of an arm. For one run, the score is the M1 metric: killed / total over the case's hand-made mutants in `keys/<id>/mutants.json`, measured by `keys/mutate.mjs` in the saved workspace. A mutant is killed when the tests under `test/` fail (or time out) with the mutant applied. A run scores 0 when `test/` holds no test file or the tests fail on the unmodified module. A run with no output, or with a missing metric, scores 0 and is reported. Difference = mean(after) - mean(before); the 95% interval is a bootstrap that resamples cases. The outcome and the decision are computed by `node tests/agents/test-writer/tally.mjs --suite tests/agents/test-writer --runs <dir>` after `score.mjs` has scored the runs; `score.mjs --compare` leaves missing metrics out of its mean, so it is not used for the decision.

## Decision rule

Keep the change only if, with 2 repeats per case per arm on the tune set, mean mutation score after is higher than before by at least 0.10 with the 95% bootstrap interval of the difference above 0, and the K1 pass rate after is not lower than before. Otherwise drop it.

## Cases

- 12 cases. Tune: 8 cases (`cases/tw-01` to `tw-06`, `tw-09`, `tw-10`). Held-out: 4 cases (`held-out/cases/tw-07`, `tw-08`, `tw-11`, `tw-12`), not used while changing the prompt.
- Unit: one case is one plain JavaScript module (60 to 90 lines; pricing rules, date ranges, a settings parser, payment-form validation, a ticket state machine, an HTTP Range parser, opening hours, a points ledger, course grades, article slugs and previews, car park fees, list pagination), CommonJS or ESM, with a `package.json` whose test script is `node --test`, and no tests.
- Each case has 13 or 14 mutants: boundary flips, wrong operators, dropped conditions, wrong defaults, a missing regex anchor, an input-mutation bug. None is equivalent to the original.
- Proof: `node keys/prove.mjs` checks that there are 8 tune and 4 held-out cases and shows, for every case, that the module with no tests scores 0 and that the reference suite in `keys/<id>/reference/` passes K1 and scores 1.0.

## Repeats per case per arm

2 on the tune set (16 runs per arm). Held-out: 2 per case per arm (8 runs per arm), run once after the decision, reported but not part of the decision.

## Secondary outcomes

- K1 pass rate: share of runs whose tests under `test/` pass on the unmodified module (`keys/run-tests.mjs`); in `tally.mjs` a run with no output or no K1 result counts as a failure.
- Per-case mean mutation score, and which mutants survive most often.
- Cost (USD) and turns per run; runs that changed files under `src/` (they can lower the score, because a mutant whose text no longer matches counts as alive).
- Held-out mean mutation score, before and after.

## Known limits

- 8 tune cases make the bootstrap interval wide; a real gain smaller than about 0.10 may not show.
- Mutants are hand-made, not generated; the score measures these bugs, not all bugs.
- `node --test test/` fails on Node 24 (a directory is read as a module path), so K1 and M1 run the files under `test/` by name instead.
- A test that times out counts as a kill; a slow but correct suite could be scored too high.
- The reference suites were written by the case writer, who knew the mutants; they prove the mutants are killable, not that a score of 1.0 is typical.
- Cases `tw-09` to `tw-12` were added after the first 8 by the key checker, which was also blind to the change under test; they are proven by `keys/prove.mjs` like the others, but no second agent checked them.
