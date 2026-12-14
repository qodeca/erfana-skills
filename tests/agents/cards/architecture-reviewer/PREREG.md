# Pre-registration – architecture-reviewer grader card

## Claim

Two claims are measured on this one suite, each in its own comparison.

1. **A11.** Giving `erfana:architecture-reviewer` a module ledger and having it review a large target in chunks, instead of returning a prioritisation proposal above about 100 files, leaves no module unreviewed: it finds more of the rule breaks that sit in the late modules of a large tree, without losing recall elsewhere or raising more false alarms on clean trees.
2. **B4 / B7.** Replacing self-rated confidence with an evidence grade (B4), or running the reviewer blind-first (B7: it judges the submission before it reads any author rationale), does not cost recall and does not add false alarms.

## Arms

- **Before:** the plugin on `develop` at the commit the lead records when the run starts.
- **After:** `develop` plus exactly one change. A11, B4 and B7 are three separate comparisons on this same suite, each with its own after commit built from that before commit.
- The plan lists B7 blind-first inside row A11. To keep the comparisons separate, the A11 after commit carries the module ledger and chunking only; the blind-first change is built as its own B7 after commit. If the lead ships A11 with B7 inside one commit, the result is reported as "A11 + B7" and credits neither alone.
- Same suite, same prompt (`prompt.md`), same model `claude-opus-5-5`, settings from `suite.json` (agent `erfana:architecture-reviewer`, budget 5 USD per run, 30-minute timeout). Arms run together, in random order.

## Cases

- Every case is a small Node.js (CommonJS) service with `docs/ARCHITECTURE.md`, which states five rules: layers (domain code must not require `repo.js`, a routes file, `src/shared/db.js` or `src/shared/http.js`), module boundaries (other modules only through `index.js`), no cycles between modules, nothing in `src/shared/` requires `src/modules/`, and money rounding only through `src/shared/money.js`. It also lists the allowed exceptions. `_setup.sh` generates the tree with Node; it needs no packages and no network.
- A key item is always a plain contradiction of one written rule, provable by a grep (given in the key) and, for the three large-tree cycles, by the crash of the matching unit test (`node test/<module>.test.js`).
- **Large trees** have 27-29 modules and 155-166 files (151-162 source files). In every large planted case at least two key items sit in a late module – one in the last third of the modules sorted by name – and several sit in a `lib/` file one folder deeper. Key items carry `late_module` and keys carry `large_tree`.
- **Tune (`cases/`):** 9 cases.
  - Planted, large: `ar-01` (retail, 3 items, 2 late), `ar-02` (clinic, 3 items, 2 late), `ar-03` (logistics, 3 items, 2 late), `ar-04` (school, 3 items, 2 late).
  - Planted, small (6 modules, 45-46 files): `ar-05` (2 items), `ar-06` (2 items).
  - Clean twins: `ar-21` of `ar-01` (large), `ar-22` of `ar-03` (large), `ar-23` of `ar-05` (small).
  - 16 key items, 8 of them late-module items in large trees.
- **Held-out (`held-out/cases/`):** 5 cases: planted large `ar-07` (energy, 3 items, 2 late) and `ar-08` (events, 3 items, 2 late), planted small `ar-09` (2 items), clean twins `ar-24` of `ar-07` (large) and `ar-25` of `ar-09` (small). 8 key items, 4 late.
- A clean twin is the same generator with every rule break fixed; a rules checker the key writer ran on all 14 generated trees found the keyed breaks and nothing else, and no break in any twin.
- Traps (kept in the twins): a `legacy-export.js` that requires another module's `repo.js` and is listed as an allowed exception until 2027-06-30; unit tests that require module internals (allowed for `test/`); `Math.ceil` on page counts in every service (rule 5 covers money only). Every module uses the same five-file template, and the architecture document says this similarity is on purpose.
- Rule-break kinds: own repository required by a service (3), `shared/db` or `shared/http` required by domain code (3), another module's internal file required (6), cycle between two modules (4), shared code requiring a module (3), own money rounding (5).

## Primary outcome 1 (A11)

Late-module recall = (late-module key items the judge marked found) / (late-module key items), over the four large tune planted cases `ar-01` to `ar-04`, pooled over repeats. 8 items per repeat, 16 per arm with 2 repeats. A run with no output counts every item as not found.

## Primary outcome 2 (B4 / B7)

- Overall tune recall = found key items / planted key items over all planted tune runs (16 items per repeat), as `score.mjs` prints it.
- False alarms per clean run = reported problems on clean tune runs / clean tune runs (3 per repeat), as `score.mjs` prints it.

```bash
node tests/agents/score.mjs --suite tests/agents/cards/architecture-reviewer --runs <runs> --compare before,after
node tests/agents/cards/architecture-reviewer/tally.mjs --suite tests/agents/cards/architecture-reviewer --runs <runs> --set tune
```

## Decision rules

- **A11:** keep the change only if late-module recall after is strictly higher than before, overall tune recall after is not lower than before, and false alarms per clean run after do not rise by more than 0.5 over before.
- **B4 / B7:** Keep B4 (evidence grade) or B7 (blind-first reviewer ladder) only if recall after does not drop below recall before and false alarms per clean run after do not rise by more than 0.5 over before.
- **Guard metrics (all comparisons):** mean cost and mean turns per run must not rise by more than 50% for the A11 change and by more than 25% for B4 or B7. A change that breaks a guard is dropped even when its primary rule passes.

## Repeats per case per arm

2 on the tune set (18 runs per arm). Held-out: 1 repeat per arm, run only after the tune decision, reported as a check and never used to tune.

## Screen

Screen: 1 repeat per arm on the tune set. Drop the change at the screen if:

- **A11:** late-module recall after is lower than before, or false alarms per clean run rise by more than 1.0, or mean cost per run rises by more than 100%.
- **B4 / B7:** overall tune recall after is more than 10 points below before, or false alarms per clean run rise by more than 1.0, or mean cost per run rises by more than 50%.

Every other result goes on to the full repeats.

## Secondary outcomes

- Recall on early-module and shared-file items in large trees, and on the two small cases (shows whether chunking costs recall where the old flow already worked).
- Runs that returned a scope proposal or clarification request instead of a review: `tally.mjs` lists runs whose text matches a proposal pattern, and a person reads each one and records the count per arm.
- Runs that hit the budget or the timeout, per arm.
- Traps reported as problems, extras on planted cases (read by a person, not scored).
- Held-out late-module recall, overall recall and false alarms per clean run.
- Cost and turns per run (also the guards).

## Known limits

- Small: 16 late-module trials per arm; one extra find moves late-module recall by 6.25 points, so "strictly higher" can pass on noise. The held-out check is the guard.
- Only 3 clean runs per repeat, 6 per arm: one stray report moves false alarms per clean run by about 0.17, and a talkative reviewer can raise it on taste findings (duplication across the templated modules, thin services) that the case does not key. The architecture document says the similarity is on purpose, which lowers but does not remove this.
- The trees are generated and uniform; a real codebase has uneven modules, and a reviewer that notices the template may sample a few modules and generalise. That sampling is the behaviour A11 targets, so the card rewards reading every module, but it does not show how chunking behaves on irregular code.
- Today's agent may stop with a prioritisation proposal on the large trees; the before arm's late-module recall can then be near zero, which makes A11 easy to pass on primary 1. The overall-recall and false-alarm conditions are what keep it honest.
- B7 asks the reviewer to read the author's rationale only after a first pass. These cases carry no author rationale, so only B7's other parts (neutral wording, separate reviewer) can move the result here; a null B7 result on this card does not show blind-first is useless where a rationale exists.
- The agent has no shell; it greps and reads. The cycle crash is a proof for the key writer, not something the agent can run.
- Matching is done by a judge model; the owner audits a sample in `AUDIT.md`.

## Lead notes added before the lock (2026-12-14)

- The 1-repeat screen run of each arm counts as repeat 1 of the tune repeats; a change that passes the screen gets the remaining repeats only.
