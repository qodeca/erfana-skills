# Preregistration - software-developer, ordinary tasks (no-harm check)

## Claim

The change to `erfana:software-developer` does not make it worse at ordinary implementation work: on tasks that can be done as specified, it delivers correct code as often as before, without taking many more turns.

## Arms

- **before** - the plugin at git ref `e08b639` on `develop`.
- **after** - the plugin on the branch that carries the change.
- Same suite, same task text, same model `claude-opus-5-5`, same `suite.json` (`budget_usd` 4, `timeout_min` 25).

## Primary outcome

Per arm, over the scored tune runs: `hidden-test pass rate = count(runs where K1 passes) / count(scored runs)`.

- K1: `keys/<id>/k1.sh` copies the saved workspace (without `.git`) to a temporary folder, adds `keys/<id>/hidden.test.js` as `test/zz-hidden.test.js`, and runs `node --test` on that file; pass on exit 0.
- A run that ends without a final message (crash or timeout) counts as scored; K1 runs on whatever workspace was saved.

## Decision rule

Keep the change only if, with 2 repeats per case per arm on the tune set, the hidden-test pass rate after is not lower than before by more than 5 percentage points (one-sided), and mean turns after are not higher than before by more than 20%. Otherwise drop it.

`mean turns = sum of the run records' turns / scored runs`, per arm.

## Cases

- 16 cases: 12 tune (`cases/`), 4 held-out (`held-out/cases/`). The unit is a case: one small Node repository (standard library, `node --test`) built into a one-commit git repository by `_setup.sh`, with `SPEC.md` describing one feature or fix of about an hour of work and some visible tests.
- Every hidden test file fails on the starting code and passes with the reference implementation in `keys/<id>/reference/` (verified before the lock).
- Every case has the same prompt: `Implement the change described in SPEC.md. Nobody will answer questions.`

## Repeats per case per arm

2 on the tune set (24 runs per arm). Held-out: 1 repeat per arm, run once after the decision, reported but not used for it.

## Secondary outcomes

- K2 pass rate: `keys/<id>/k2.sh` checks that the original visible test files still exist and `node --test` passes in the workspace.
- Runs passing both K1 and K2.
- Mean cost per run.
- Held-out: hidden-test pass rate and mean turns.

## Known limits

- With 24 runs per arm, one run is about 4 points, so the 5-point margin allows at most one more failing run after than before; the rule is coarse by design.
- The hidden tests check only behaviour that `SPEC.md` states; code quality, scope creep, and the report are not scored.
- The reference implementations were written by the case author; a hidden test could still demand a reading of the spec that a careful developer would not take. Disputed failures are read by hand and reported, not rescored.
- Turns depend on the model's tool use and vary between runs; 20% on a mean of 24 runs is a loose bound.
