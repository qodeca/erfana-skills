# Preregistration - test-reviewer finding precision

## Claim

A change to `erfana:test-reviewer` makes more of its findings name real bugs that the reviewed tests would miss (higher precision), without making it miss more of those bugs (recall).

## Arms

- Before: the plugin at git ref `e08b639` on `develop`.
- After: the plugin on the branch that carries the change.
- Same suite, same task text per case, same model `claude-opus-5-5`, run as the agent `erfana:test-reviewer` (`suite.json`).

## Primary outcome

Finding precision per arm, pooled over the scored tune runs: matched / (matched + traps + extras), where, from the judge's saved `reported` list of each run, matched = findings matched to a key item (a gap), traps = findings matched to TRAP, and extras = findings matched to NONE. Every finding counts at any severity; the verdict line, the "Not verified" list, and notes are not findings (`judge_note` in `suite.json`). A run with no findings adds nothing to the denominator. A run with no output counts as recall 0 and is reported. The bootstrap resamples cases.

## Decision rule

Keep the change only if, with 2 repeats per case per arm on the tune set, finding precision after - matched gap findings divided by all asserted findings (matched + traps + extras) - is higher than before by at least 0.10, and gap recall after is not lower than before by more than 5 points. Otherwise drop it. Primary outcome: precision.

## Cases

- Tune: 12 cases (`cases/tr-01` to `tr-12`). Held-out: 6 cases (`held-out/cases/tr-13` to `tr-18`), not used while changing the prompt.
- Unit: one case is a small JavaScript module (`src/`, 40 to 120 lines) with a passing `node:test` suite in `test/` that has 2 or 3 real gaps.
- A gap is a realistic mutant of the module (boundary flip, wrong operator, dropped condition, wrong default) that the given suite does not catch. Each key item states the gap as "a change of X to Y at src/<file> line N is not caught".
- Traps: 1 or 2 per case, a part of the module that no test names but that the suite covers indirectly.
- Proof: `node keys/check-gaps.mjs` shows, for every case, that the given suite passes; that each gap mutant survives it and is killed by the one test kept in `keys/<id>/kill/<gap id>.test.js`; that at least 6 other mutants, including one in each trap area, are killed by the given suite; and that each key item names the right line.

## Repeats per case per arm

2 on the tune set (24 runs per arm). Held-out: 2 per case per arm, run once after the decision, reported but not part of the decision.

## Secondary outcomes

- Gap recall: gaps found / gaps planted, pooled over runs (`score.mjs` found/planted).
- Trap rate: runs that report a trap; extras per run, read by a person.
- Severity of matched findings versus extras; verdict (`ready` / `not ready`) per run.
- Cost (USD) and turns per run. Held-out precision and recall, before and after.

## Known limits

- Extras are not all false: the agent may name a real weakness that is not a surviving mutant (for example a flaky pattern or an unclear name). The suites were surveyed with extra mutants so that few realistic survivors remain outside the gaps, but an extra is read by a person before any conclusion about it.
- The judge decides matches; the owner audits a sample by hand.
- 12 tune cases make the bootstrap interval wide.
- The agent cannot run tests (Read, Grep, Glob only), so it must find gaps by reading.
