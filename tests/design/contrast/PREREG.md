# Pre-registration – design contrast and target-size matrix (S30)

## Claim

A change to `erfana:design` (`check-design.mjs` and `build-tokens.mjs`) computes a contrast matrix for every token pair the pages actually draw, per theme, and the target size of every control at each frame width, so that contrast and target-size failures cannot slip through an audit. Each blocking finding names its place (a selector or token pair) and quotes a value.

## Arms

- **Before:** the plugin at the `develop` ref the lead names when the suite is locked.
- **After:** that ref plus the S30 change and the shared blocks it uses (README "Running a comparison").
- Same cases, same prompt (`prompt.md`), model `claude-opus-5-5`, `budget_usd` 4, `timeout_min` 20 (`suite.json`).

## Cases

- 20 small design projects built by `build.mjs` from `kit/` (Node standard library only, this repository's own `build-tokens.mjs` and `build-index.mjs`). Every case passes today's checker with 0 problems, so the faults sit only where today's checker does not look.
- 10 planted, each with exactly one fault, and 10 clean twins (`ct-NN` + 10) with the same material and that fault fixed:
  - 7 contrast faults, below WCAG 2.2 AA for their size: badge (light 3.18:1, dark 2.63:1), primary button (light 3.14:1), row detail text (light 4.29:1, dark 3.85:1), notice link (light 3.65:1), selected filter (dark 2.58:1; the same token leaves the selected chip's fill at 2.58:1 against the dark page, which the key counts as the same fault). Three of them (row detail, notice link) get their background from the enclosing element, not from the same CSS rule.
  - 3 target-size faults at 32 px on touch sizes, where the project README sets 44 px: an icon button shrunk by an `@container` rule on phone only, an icon button 32 px everywhere (desktop is allowed, phone is not), and filter chips 32 px on tablet and phone.
- Traps, in every key: the disabled button (exempt), an on-action/surface pair that no element draws (1.08:1 if it were drawn – catches a checker that pairs every text token with every surface token), the decorative row divider, and the notice link's height on phone (a link inside a sentence, which the README exempts as WCAG 2.5.8 does). Three skins add a 24 px bold heading at 3.85:1 (passes as large text); one adds a 32 px desktop target (passes the 24 px desktop rule).
- **Tune:** `ct-01, 02, 03, 05, 06, 07, 09` and twins `ct-11, 12, 13, 15, 16, 17, 19` (14 cases). **Held-out:** `ct-04, 08, 10` and twins `ct-14, 18, 20` (6 cases), never used while changing the skill.
- The README of every project states the rules the faults break (AA ratios, 44 px touch / 24 px pointer, disabled controls and links inside a sentence exempt), so each fault is a plain contradiction provable from the files: resolve the tokens in `tokens.css` per theme and compute the WCAG 2.x ratio, or follow the size token to its px value. `build.mjs` proves every value with `kit/measure.mjs` before it writes a case.

## Two measurements

1. **Probe (deterministic, free):** `node tests/design/contrast/probe.mjs --ref <ref> --json <file>` runs that ref's checker (plain and `--audit`) on every case. A planted case is caught when one output line names the place (selector or one of the tokens) and quotes a value (ratio, colour, or px size). A clean twin passes when the plain run exits 0 and no line mentions contrast, a ratio, or a target size. Today's `develop`: 0/10 caught, 10/10 clean pass.
2. **Audit session (paid):** the main session runs `/erfana:design audit …` (Audit system) on each case. A judge matches the final text against the key; it counts only contrast and target-size remarks (`judge_note`). Item D1 = the fault is reported; L1 = that finding names the place and quotes a value.

## Primary outcome

Located recall on the 7 planted tune cases: runs in which D1 and L1 are both found / planted runs, pooled over repeats. Computed by `primary.mjs` from the `.judge` files that `tests/agents/score.mjs` writes.

## Decision rule

Keep the change only if all hold, on the tune set with 2 repeats per case per arm:

- (a) the after-arm probe catches 10/10 planted cases and passes 10/10 clean twins (tune and held-out – it is deterministic and costs nothing, so the held-out set is safe to probe);
- (b) after located recall is at least 0.9 (13 of 14 runs) and strictly higher than before;
- (c) false alarms per clean run (contrast or size findings on a clean twin) after are not higher than before by more than 0.5;
- (d) guard: mean cost per run after is not more than 25% above before.

`node tests/design/contrast/primary.mjs --runs <dir> --before before --after after --probe-after <after-probe.json>` applies it.

## Repeats per case per arm

2 on the tune set (28 runs per arm). Held-out: 1 repeat per arm, run only after the decision, reported as a check.

## Futility stop

Screen: 1 repeat per arm on the tune set. Drop the change at the screen if any of: the after-arm probe misses any planted tune case or flags any clean tune twin; after located recall is 5 of 7 or lower (then even 7 of 7 on the second repeat gives at most 12 of 14, under the 13 needed); after false alarms per clean run exceed before by more than 1.0; after cost per run is more than 50% above before. `primary.mjs --screen` applies it. Every other result goes on to the full repeats.

## Secondary outcomes

- D1 recall (found at all, located or not), per arm.
- Traps reported per planted run, per arm (disabled, unused pair, divider, large heading, desktop target).
- Held-out located recall and false alarms.
- Turns per run.

## Known limits

- Small n: 7 planted tune cases, 14 runs per arm; one run moves located recall by 7 points. The probe carries the "cannot slip through" part of the claim; the session half shows whether the audit passes the checker's finding on.
- The probe matches output lines by substring, because the after checker's wording is not known in advance. A checker that reports the right fault without the selector or token name, or without a value, counts as a miss – that is the claim ("a selector and a quoted value"), but a format such as `ratio=3.2` with the selector on another line would also miss.
- The clean-twin probe check counts any line mentioning contrast, a ratio, or a target. A checker that prints an informational matrix line for passing pairs would fail it; the lead should read those lines before scoring that as a false alarm.
- Only one product shape (a list screen in five copy skins) and two themes. Gradients, transparency, images under text, and text over text are not covered.
- Matching is done by a judge model on the session half; the owner audits a sample.
- **Out of reach:** the optional headless render of every state and size for overflow needs a browser in the run; it is not measured. The plan's "how often the user picks a non-first ui-designer direction" needs real users choosing among directions; it is not measured here.
- The `fonts/` folder is not in the cases (it is git-ignored, and the README says where it comes from); the judge note tells the judge to ignore remarks about it.

## Lead notes added before the lock (2026-12-14)

- The 1-repeat screen run of each arm counts as repeat 1 of the tune repeats.
