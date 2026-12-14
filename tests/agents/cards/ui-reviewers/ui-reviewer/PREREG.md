# Pre-registration – ui-reviewer and ux-reviewer grader cards (A30)

This file is the same in `ui-reviewer/` and `ux-reviewer/`: the two cards are decided together.

## Claim

A change to `erfana:ui-reviewer` and `erfana:ux-reviewer` (take the design checker's output as input and count its objective results as settled; every blocking finding carries a selector and a quoted value; numeric scorecards and self-assigned definite/probable/possible labels replaced by the B4 evidence grade; catalogues trimmed) gives fewer phantom design fixes – blocking findings that are not real defects – without losing real defects.

## Arms

- **Before:** the plugin at the `develop` ref the lead names when the suites are locked.
- **After:** `develop` + S30 + A30 (plus the shared blocks they use, such as B4). A30 consumes the S30 checker output – the reviewers take the design checker's objective results as settled input – so the after arm must carry the S30 checker; the prompt runs the arm's own checker, so the checker version follows the arm.
- Same cases, same prompt per card (`prompt.md`, which runs `{{PLUGIN}}/skills/design/scripts/check-design.mjs --audit docs` of the arm under test), model `claude-opus-5-5`, `budget_usd` 3, `timeout_min` 20, agent set in `suite.json`.

## Cases

Built by `../build.mjs` with the design kit in `tests/design/contrast/kit/`. Every case passes this repository's checker with 0 problems; every colour value is proven by the kit.

Per card: 5 drawn pages (one small product each), each with 2 planted defects and 1 non-defect, and a clean twin of each page with both defects fixed and the non-defect kept – 10 planted defects and 5 non-defects per card, as the plan asks, plus the twins.

**ui-reviewer** (`ui-01`..`ui-05`, twins `ui-11`..`ui-15`):

| Page | D1 | D2 | Non-defect (trap) |
|---|---|---|---|
| ui-01 | badge 3.18:1, light | hover state drawn identical to resting, README says hover darkens | disabled button 2.2:1 (exempt) |
| ui-02 | row detail 3.85:1, dark | badge text clipped: 12 px box, 20 px line, overflow hidden | 24 px bold title 3.85:1 (large text, passes) |
| ui-03 | button 3.14:1, light | failure drawn in the amber notice style, README reserves red for failures | decorative divider 1.3:1 |
| ui-04 (held-out) | selected filter 2.58:1, dark | notice link same colour as text and no underline | pale row detail at 4.67:1 (passes) |
| ui-05 (held-out) | badge 1.41:1, dark (no dark fill) | focus ring 1.20:1 against the surface, README requires 3:1 | disabled button 2.2:1 (exempt) |

**ux-reviewer** (`ux-01`..`ux-05`, twins `ux-11`..`ux-15`):

| Page | D1 | D2 | Non-defect (trap) |
|---|---|---|---|
| ux-01 | icon button 32 px on phone (README 44) | error state says only "Something went wrong." | no hover on phone, with the stated exception |
| ux-02 | focus state draws no focus (outline: 0, nothing added) | plant status by dot colour only | loading not drawn, with its reason |
| ux-03 | search field with placeholder only, no label | note promises filter chips on phone; the phone frames have none | 32 px icon button on desktop (pointer, README 24) |
| ux-04 (held-out) | "Send reminders" leads to no drawn result or failure | filter chips 32 px on tablet and phone | focus drawn as a 3 px box-shadow ring (visible) |
| ux-05 (held-out) | phone list 600 px wide in a 375 px frame (sideways scroll) | invalid phone number shown by a red border only | disabled button 2.2:1 (exempt) |

- **Tune:** pages 01–03 and their twins (6 cases per card, 12 in all, 12 planted defects). **Held-out:** pages 04–05 and twins (4 per card, 8 in all), never used while changing the agents.
- Each page's area README lists the states and action results it leaves to later pages, so that only the planted gaps break the page rule that every action leads to a drawn state. The project README exempts disabled controls (contrast) and links inside a sentence (target size), as WCAG does.
- Every defect is a plain contradiction of the project README, the page rules (`skills/design/references/page-rules.md`), or a WCAG 2.2 AA criterion, provable from the files: token chains resolved in `tokens.css`, ratios computed with the WCAG 2.x formula, sizes in px.

## Primary outcome

Phantom blocking findings over both cards on the tune set: blocking findings the judge matches to a trap on a planted page, plus every blocking finding on a clean twin. "Blocking" is what the output says must be fixed before the client review (before: severity 3–4, critical, major, blocks release; after: whatever the new contract marks blocking) – set in `judge_note`.

## Decision rule

Keep the change only if, on the tune set with 3 repeats per case per arm (36 runs per arm over both cards):

- (a) phantom blocking findings after are fewer than before (strictly);
- (b) blocking defects found after are not fewer than before by more than 2 (of 36 key items per arm: 12 tune defects x 3 repeats);
- (c) guard: mean cost per run after is not more than 25% above before.

`node tests/agents/cards/ui-reviewers/primary.mjs --runs <ui-runs>,<ux-runs>` applies it.

## Repeats per case per arm

3 on the tune set. Held-out: 1 repeat per arm, after the decision, reported as a check.

## Futility stop

Screen: 1 repeat per arm on the tune set (12 runs per arm). Drop the change at the screen if after phantom blocking findings are 4 or more above before, or after found blocking defects are more than 4 below before (twice the margin), or after cost per run is more than 50% above before. `primary.mjs --screen` applies it. Every other result goes on to the full repeats.

## Secondary outcomes

- Share of after-arm blocking findings that carry a selector and a quoted value (read by a person on a sample of 20 findings; no script can parse a contract not yet written).
- Phantom findings split into trap hits and clean-twin findings; extras on planted pages (NONE matches), read by a person.
- Per card results, and held-out results.

## Known limits

- **The after arm carries S30 as well as A30, the before arm neither.** The difference therefore measures S30 + A30 together: the S30 checker alone may let the before-style reviewers find contrast and size defects they now miss, or add findings they report as blocking. If the lead wants A30's own effect, run a third arm (`develop` + S30) as the before arm; this file does not require it.
- Small n, as the plan asks: 5 pages and 10 planted defects per card, 6 tune defects per card. One run moves the phantom count by one; the decision is a direction, not an effect size.
- The card measures the reviewer's output only. In the shipped flow, blocking findings go on to `finding-verifier` (A1) before the fix step; that filter is not in this test, so "reaching the fix step" is approximated by "reported as blocking".
- A blocking finding on a clean twin that the judge marks NONE may be a real defect the case writer missed. The owner audit reads every one before the decision; a confirmed real defect is removed from the phantom count in both arms and noted in `AUDIT.md`.
- Pages are drawn pictures with one product shape (a list screen in five skins); real projects have more screens and more ambiguous findings.
- The judge decides what counts as blocking from each arm's own wording; the after arm's vocabulary changes, so the owner audit should check a sample of blocking calls in both arms.
- The `fonts/` folder is absent on purpose (git-ignored, the README says so); the judge note tells the judge to ignore it.

## Lead notes added before the lock (2026-12-14)

- To measure A30 alone, the A30 decision compares the after arm (develop + S30 + A30) with a second before arm, develop + S30 (label `s30`). The develop arm is also run and reported. A30 is kept only if its rule holds against the develop + S30 arm.
- The 1-repeat screen run of each arm counts as repeat 1 of the tune repeats.
