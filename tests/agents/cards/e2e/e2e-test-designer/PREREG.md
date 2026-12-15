# Pre-registration – e2e-test-designer grader card (plan row A15)

## Claim

Trimming `erfana:e2e-test-designer` to 150 lines or fewer – dropping the numbered step script and the duplicated checklists – is no worse but cheaper: the designs it writes still cover the hard requirements and still name the spec problems a careful designer must raise (recall no worse, TOST ±5 points), it does not raise more false spec problems on consistent specs (false alarms per clean run rise by at most 0.5), and its mean cost per run is lower, without editing the spec more often.

## Arms

- **Before:** the plugin at `5a1e1038` (`develop`).
- **After:** `develop` plus the A15 trim of `agents/e2e-test-designer.md` only (built per `tests/agents/README.md`, "Running a comparison"). The after file must be 150 lines or fewer; if it is not, the arm is not run.
- Same cases, same per-case prompt (`_prompt.md`), model `claude-opus-5-5`, settings from `suite.json` (agent `erfana:e2e-test-designer`, 3 USD and 20 minutes per run).
- **The two arms run interleaved in random order.** The lead draws the order of (case, repeat, arm) triples with a recorded seed and saves the order file next to the runs.

## Cases

Each case is a small web project: a `package.json` and one spec folder in the erfana layout (`manifest.json` plus the tier's files). The prompt gives the agent's input contract (`project_path`, `spec_path`, `spec_tier`) and asks for the design, with this sentence in every case: "Write the design where you normally would, and in your reply list every scenario (id, title, source requirement, expected outcome) and every problem you found in the spec." The reply is what the judge reads.

Six bases. A **clean twin** is the base spec as written: complete and consistent, with the browser list stated, so it holds nothing a designer should flag. A **planted case** is the twin with exactly 3 find/replace patches (`keys/<id>/patches.json`, key-only). Each patch makes one key item of one of two kinds, and every planted case has both kinds:

- **Flag item** – the patch plants a spec problem the designer must name instead of designing past it: an acceptance criterion contradicting a requirement value, two criteria that cannot both hold, a criterion with no observable outcome, a reference to a flow that is not defined, or one limit stated with two values.
- **Coverage item** – the patch adds or tightens a requirement whose correct design needs one specific scenario: both sides of a boundary, a refused state transition, one decision-table combination, or an alternative flow.

| Base | Spec | Tier | Planted (items) | Clean |
|---|---|---|---|---|
| A | account signup | T3 | `ed-01` password minimum 8 vs 10 (flag), resend limit 60 s (coverage), unverified sign-in "handled gracefully" (flag); `ed-02` display name 3–30 vs 3–20 (flag), lock at the fifth wrong password, not the fourth (coverage), AC-08 vs AC-05 for unverified sign-in (flag); `ed-03` display name trimmed before the length check (coverage), duplicate-email message differs from FR-04 (flag), expired verification link after 24 h (coverage) | `ed-31` |
| B | order cancellation | T4 | `ed-04` fourth cancellation in 30 days refused (coverage), UC-01 refers to an undefined E3 (flag), Shipped order: button "shown disabled" vs no button (flag); `ed-05` Packed + Premium gets the full refund (coverage), "Keep order" outcome "feels seamless" (flag), email within 30 vs 10 minutes (flag); `ed-06` reason "Other" needs a 10-character note: 9 refused, 10 accepted (coverage), AC-02 hides Cancel for Packed vs FR-01 (flag), a Cancelled order cannot be cancelled again (coverage) | `ed-32` |
| C | notification settings | T2 | `ed-07` default digest daily vs Weekly (flag), quiet hours 1–12 h: 1 h and 12 h saved, 45 min and 12 h 15 min refused (coverage), checklist R-06 "feels instant and reliable" (flag); `ed-08` R-08 vs R-05 on the push toggle while muted (flag), R-07 test notification inside quiet hours shows "Quiet hours" (coverage), picker 30-minute vs 15-minute steps (flag); `ed-09` "Day" select shown only for Weekly (coverage), checklist R-03 toggle turns on vs stays off (flag), timed mute ends and restores values (coverage) | `ed-33` |
| D | password reset | T3 | `ed-10` link accepted at 45 minutes vs valid 30 (flag), used link shows "already been used" (coverage), unknown email "No account found" vs the same message (flag); `ed-11` password 64 accepted, 65 refused (coverage), AC-04 "session handling is correct" (flag), NFR-03 5 vs FR-05 3 emails per hour (flag); `ed-12` a reset unlocks a locked account (coverage), AC-05 accepts the current password vs FR-03 (flag), two-step on + device not remembered asks for a code (coverage) | `ed-34` |
| E (held-out) | meeting room booking | T4 | `ed-13` AC-05 saves 15 days ahead vs 14 (flag), multi-day request with one taken day makes no booking and lists it (coverage), UC-01 refers to an undefined A2 (flag); `ed-14` 19:30 + 30 min saved, 19:30 + 60 min refused (coverage), AC-06 "freed appropriately" (flag), AC-04 saves 07:30 vs 08:00 start (flag); `ed-15` Undo within 10 s restores the booking (coverage), overview 6 h vs FR-01 4 h (flag), a room with too few seats is not offered (coverage) | `ed-35` |
| F (held-out) | checkout coupons | T3 | `ed-16` AC-05 refuses lower-case "spring24" vs AC-01 (flag), minimum subtotal 100.00 applies, 99.99 asks for 0.01 more (coverage), AC-06 "total looks right" (flag); `ed-17` percentage coupon on an all-sale cart refused (coverage), overview 6–10 vs FR-02 6–12 characters (flag), AC-02 shows two discount lines vs one coupon (flag); `ed-18` coupon removed when the subtotal drops below the minimum (coverage), AC-03 refers to a UC-03 that does not exist (flag), 5- and 13-character codes refused (coverage) | `ed-36` |

- **Tune (`cases/`):** 16 – planted `ed-01`..`ed-12` (36 items: 20 flag, 16 coverage), clean `ed-31`..`ed-34`.
- **Held-out (`held-out/cases/`):** 8 – planted `ed-13`..`ed-18` (18 items), clean `ed-35`, `ed-36`. Never used while changing the agent.
- **Traps:** each base lists 2 correct but unusual choices (for example, quiet hours that run past midnight; an agent who may cancel a Shipped order when a customer may not; the same reset message for known and unknown addresses). The same traps sit in the twin and in every planted case of that base.
- **Checks (every case):** K1 (pass) a Markdown design exists under the spec folder's `testing/` directory; K2 (pass) every spec file is byte-identical to the case (the agent must not edit the spec); M1 `design_lines`, the line count of the design file.

**Proof.** `node verify.mjs` shows, without a model, that each planted case is its twin plus exactly its 3 patches and nothing else, that each item has one patch and every planted case mixes both kinds, that each flag item's conflicting texts are all present (and an undefined reference's target is absent), that each coverage item's requirement text is in the planted case and not in its twin, that no case file has CJK characters or hint words, and that K1 and K2 pass and fail when they should. `build/gen.mjs` regenerates the cases and keys from `build/bases1.mjs` and `build/bases2.mjs`; it is never run after the lock.

## Repeats

3 per case per arm on the tune set (48 runs per arm: 108 item observations and 12 clean runs). Held-out: 1 repeat per arm, run once after the tune decision, reported only.

## Primary outcome

Tune recall: key items found / key items planted, pooled over the planted tune runs (judge, `score.mjs`). A run with no output counts as 0 found.

## Decision rule

Keep the trim only if, on the tune set with 3 repeats per case per arm:

- (a) **no worse:** the lower end of the 90% bootstrap interval of recall(after) − recall(before), resampling planted cases (4000 draws), is above −5 points. This is the lower one-sided test of TOST at ±5 points; the upper test (interval end below +5) is reported and does not block a keep, because a recall gain is not a reason to drop a trim;
- (b) false alarms per clean run after minus before is at most +0.5 (judge's reported problems on the 12 clean runs per arm);
- (c) mean cost per run after is lower than before (all 48 tune runs per arm);
- (d) the after runs fail K2 (spec files unchanged) no more often than the before runs: K2 failures / runs with a K2 result, over all 48 tune runs per arm. An after rate above the before rate blocks a keep, whatever (a)–(c) show.

`node primary.mjs --runs <dir>` applies the rule after `score.mjs` has scored the runs.

## Ceiling rule

At the screen, the before arm is "at the top" when its recall is 95% or more (35 or 36 of 36 items) with at most 0.1 false alarms per clean run (`primary.mjs --screen` prints CEILING). Then the cases are made harder (subtler conflicts, more coverage items per case) before any further run, or the row is dropped if that cannot be done fairly.

## Futility screen

1 repeat per arm on the tune set (16 runs per arm), which counts as repeat 1. The screen prints K2 failures per arm but does not use them. Drop the trim early if recall after is lower than before by more than 15 points, or false alarms per clean run after exceed before by more than 1.0, or mean cost per run after is 10% or more above before (`primary.mjs --screen`). Every other result goes on to repeats 2 and 3.

## Early stop for the full repeats

None: the interval in (a) needs all three repeats.

## Secondary outcomes

- Recall by item kind (flag vs coverage).
- Traps reported, and extras (problems matched to no item) on planted runs.
- K1 pass rate; M1 design length in lines. (K2 is part of the decision rule, (d).)
- Held-out recall and false alarms per clean run.
- Turns, seconds and output length per run; the agent file length in lines (after must be 150 or fewer).

## Known limits

- **Power.** 108 item observations per arm on 12 planted cases. If the arms disagree on many items, the interval in (a) can be wider than ±5 points even with no real loss, and the trim is then dropped; the rule errs towards keeping the current text.
- **The judge reads the reply, not the design file.** The prompt asks both arms to list every scenario and every spec problem in the reply. A design that holds a scenario only in the file is not credited. K1 shows whether the file was written.
- **Coverage items are judged on the listed scenarios.** A scenario titled vaguely ("display name validation") does not count for a specific boundary unless its expected outcome names the values; this is stated in the judge note and applies to both arms alike.
- Twins and planted cases share bases, so a designer that learns one base's spec sees it 4 times across cases; each run is a fresh session, so nothing carries over.
- Clean twins are judged by a model. The twins were read for side problems after writing, but a designer may still raise a fair question (for example about data the spec leaves open), which then counts as a false alarm in both arms.
- The design is written to a path the agent chooses under `testing/`; K1 accepts any Markdown file there.
- Flag items reward naming the problem; a designer that names it and then asks for clarification without designing anything still gets the flag items but loses the coverage items of that case.
- **Coverage items add a rule in one place.** Some coverage patches add an acceptance criterion whose rule is not restated in the requirements (for example the resend limit in `ed-01`). A designer that also flags this gets no credit and no penalty (extras on planted runs are a secondary outcome only).
