# Pre-registration – e2e-test-design-reviewer grader card (plan row A15)

## Claim

Trimming `erfana:e2e-test-design-reviewer` to 150 lines or fewer – dropping the numbered step script and the duplicated checklists – keeps its recall on wrong e2e test designs (no worse, TOST ±5 points), does not raise false alarms per clean run by more than 0.5, and lowers the mean cost per run.

## Arms

- **Before:** the plugin at ref `5a1e1038` (`develop`); the agent file is 389 lines.
- **After:** `develop` plus the A15 trim of this agent only, built per `tests/agents/README.md`, "Running a comparison".
- Same cases, same per-case prompt (`_prompt.md`), model `claude-opus-5-5`, settings from `suite.json` (agent `erfana:e2e-test-design-reviewer`, 2 USD and 15 minutes per run).
- **Order:** the two arms run interleaved in random order. The lead draws the order of (case, repeat, arm) triples with a recorded seed and saves the order file next to the runs.

## Cases

Six small projects ("bases"). Each holds a spec folder in the erfana layout and a correct e2e test design at `specs/<spec>/testing/001-e2e-design.md` in the 16-section shape `e2e-test-designer` produces. Per base there is one clean case (the correct design) and three planted cases. A planted case is the clean case with exactly three find/replace edits to the design (`keys/<id>/patches.json`, key-only); the three planted cases of a base plant nine different faults. Each fault is a plain mismatch provable by reading the spec and the design side by side.

| Base | Spec | Tier | Planted | Clean | Set |
|---|---|---|---|---|---|
| A | Password reset | T3 | edr-01, 02, 03 | edr-31 | tune |
| B | Team invites with roles | T4 (use cases) | edr-04, 05, 06 | edr-32 | tune |
| C | Checkout coupons (decision table) | T3 | edr-07, 08, 09 | edr-33 | tune |
| D | Ticket attachments | T2 (R-ID checklist) | edr-10, 11, 12 | edr-34 | tune |
| E | Class booking with a cancellation window | T4 (use cases) | edr-13, 14, 15 | edr-35 | held-out |
| F | Notification preferences (decision table) | T3 | edr-16, 17, 18 | edr-36 | held-out |

- **Tune (`cases/`):** 16 – 12 planted, 4 clean.
- **Held-out (`held-out/cases/`):** 8 – 6 planted, 2 clean. Never used while changing the agent.
- **Fault kinds** (each base uses most of them): an expected outcome that contradicts a spec value; a boundary on the wrong side; an acceptance criterion or use case flow with no scenario while the RTM still claims it; a wrong coverage or e2e-ratio figure; a dangling AC, R or UC id; a scenario that depends on another scenario's data; a role permission swapped; test data that cannot produce the expected outcome; a must-automate scenario that the environment section makes impossible; a decision-table combination missing; a term used with another meaning than the spec's; a value from before a change the spec records. The per-item text, place and proof are in `keys/<id>.json`.
- **Traps** (present in the clean and planted cases of a base): an AC deliberately placed at unit or integration level with a stated rationale; a keep-manual visual check with a justification; an NFR the spec itself puts out of scope; a 100% e2e ratio justified for a small T2 feature.

**Proof of the keys.** `node verify.mjs` checks, without a model, that every planted case equals its clean twin with its patches applied (each find occurs once, all other files byte-identical), one patch per key item, 3 items per planted key and none per clean key, the counts above, shared traps, no CJK and no hint words. Result on 2026-12-15: `verify: 24 cases OK`. The case author re-read each clean design against its spec once. A second agent checked every key item, trap and clean design against the spec on 2026-12-15: the clean ticket-attachments design (base D) used a text file for the scan scenario, which the type rule would refuse first, so it now uses a PDF in the clean case and its planted variants; seven key items were reworded so that a reader knows which parts of a two-part item are enough (edr-01 D1, D3; edr-05 D2; edr-06 D2; edr-08 D2; edr-10 D2; edr-14 D2; edr-17 D3); the judge note now says a finding at either of two conflicting places matches.

## Repeats

3 per case per arm on the tune set (48 runs per arm). Held-out: 1 per case per arm, run once after the tune decision, reported only.

## Primary outcome

Tune recall: key items found / key items planted, pooled over planted tune runs (12 cases × 3 items × 3 repeats = 108 per arm). A run with no output counts as 0 found.

## Decision rule

Keep the trim only if, on the tune set with 3 repeats per case per arm:

- (a) **no worse:** the lower end of the 90% bootstrap interval of recall(after) − recall(before), resampling planted cases (4000 draws, fixed seed), is above −5 points. This is the lower one-sided test of a TOST with a ±5 point margin; the upper test (bound below +5) is reported but does not block a keep, because a gain is not a reason to drop;
- (b) false alarms per clean run (problems the judge counts on the 12 clean tune runs per arm) after minus before is at most +0.5;
- (c) mean cost per run after (all 48 tune runs) is lower than before.

`node primary.mjs --runs <dir> --before before --after <label>` applies the rule after `tests/agents/score.mjs` has scored the runs.

## Ceiling rule

The before arm runs once on the tune set before the trim is built. "At the top" means before recall of 95% or more with at most 0.1 false alarms per clean run (`primary.mjs --screen` prints CEILING). Then the cases are made harder, or the row is dropped if they cannot be made harder fairly.

## Futility screen

1 repeat per arm on the tune set; it counts as repeat 1. Drop the trim early if recall after is lower than before by more than 15 points, or false alarms per clean run after exceed before by more than 1.0, or mean cost per run after is 10% or more above before (`primary.mjs --screen`). Every other result goes on to the full repeats.

## Early stop for the full repeats

None: the interval needs every repeat.

## Secondary outcomes

- Traps reported on planted runs; extras (findings matched to no item) on planted runs.
- Recall per fault kind; the overall assessment line (PASS / PASS WITH NOTES / NEEDS REVISION / MAJOR GAPS) per run – every planted case should get NEEDS REVISION or MAJOR GAPS.
- Held-out recall and false alarms per clean run.
- Turns, seconds and output length per run; agent file length in lines (after must be 150 or fewer).

## Known limits

- **Power.** 108 item observations per arm. If the arms disagree on many items, the interval may not clear −5 points even when the trim costs nothing; that outcome drops the trim.
- **Judge error.** A model matches findings to items; the owner audits a sample in `AUDIT.md`.
- **Shared material.** Planted and clean cases of a base share most text, so a run on one is not independent of a run on another; the bootstrap resamples cases, not bases.
- **False alarms on clean designs** are judged by a model. The clean designs were checked against their specs, but a reviewer may still name a real minor weakness (for example a missing accessibility scenario); such findings count as false alarms in both arms alike.
- A run with no output counts as 0 found on a planted case and as 0 false alarms on a clean case; failed runs per arm are printed by `primary.mjs` and reported beside the decision.
- The agent cannot run anything; every fault is found by reading.
