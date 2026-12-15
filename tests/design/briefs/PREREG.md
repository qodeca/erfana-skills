# Pre-registration – trimmed ui-designer and ux-designer (A29)

## Claim

Cutting `erfana:ui-designer` and `erfana:ux-designer` to 200 lines or fewer each (tutorial catalogues removed; job, contracts, constraints and project rules kept) makes design runs cheaper without making the designs worse: the referee checker passes as often, the designs carry no more failing colour pairs, and a blind judge does not prefer the old agents' designs.

## Arms

- **Before:** the plugin at the `develop` ref the lead names when the suite is locked.
- **After:** that ref plus the A29 change only.
- Each case runs the main session with its own `_prompt.md`: `/erfana:design <brief> Just design it – I will review the pages afterwards.` (New design, headless, no interview; the skill calls both designer agents and the reviewers). Model `claude-opus-5-5`, `budget_usd` 20, `timeout_min` 60 (`suite.json`).

## Cases

- 12 briefs, each in a small project that already has a design system (tokens with light and dark themes, eight components, six of them with doc pages, a README with contrast and 44 px / 24 px target rules) and one list screen, built by `build.mjs` from `tests/design/contrast/kit/` (the clean projects of the contrast suite, five product skins). Every project passes the checker with 0 problems before the run.
- Each brief asks for one new screen or short flow with named states, including a failure or an empty state. Three use desktop, tablet and phone; the rest desktop and phone.
- **Tune:** `b01`–`b08`. **Held-out:** `b09`–`b12`, never used while trimming the agents.
- This is not a defect suite: keys hold no items, only checks.

## Measures

All from the saved workspace of each run, with the **referee**: the design checker at the pinned ref `68c2c97` (`checks/referee.mjs`, override with `REFEREE_REF`), the same for both arms, run with `--no-date` because scoring happens on another day than the run.

- **K1 referee pass:** the referee passes `docs/` with 0 problems **and** the run added at least one new screen page under `docs/designs/` (a run that draws nothing does not pass). New or changed pages are counted against the fixture's first commit, so a run that commits its own work still counts.
- **M1** referee problem count; **M2** failing colour pairs: rules in the project's CSS (component sheets and page `<style>` blocks) that set a text colour and a background through tokens, resolved in `tokens.css` for every theme, below 4.5:1 (disabled rules skipped); **M3** new or changed screen pages.
- **Blind pairwise preference** (`pairwise.mjs`, costs judge tokens): for each brief and repeat both arms ran, a judge sees the brief and the HTML and CSS each run added or changed, labelled A and B, and picks the better deliverable or a tie. Each pair is judged in both orders; a pick that flips with the order counts as a tie. The after arm scores 1, 0.5 or 0.
- **Cost** per run (from `run.mjs` records).

## Primary outcome

Referee pass rate (K1), after minus before, on the tune set.

## Decision rule

Keep the change only if all hold on the tune set with 3 repeats per brief per arm (24 runs per arm). Intervals are 90% bootstrap intervals over briefs (two-level: briefs, then repeats).

- (a) **Referee pass, TOST at +/-5 points:** the lower bound of the after-minus-before pass-rate interval is at or above -5 points. (An interval wholly above +5 points means better, which also keeps.)
- (b) **Preference, TOST at +/-5 points around 50%:** the lower bound of the after win-share interval is at or above 45%.
- (c) **Blocking findings:** the upper bound of the after-minus-before interval for failing colour pairs per run is at or below 0.5.
- (d) **Guard, the point of the change:** mean cost per run after is lower than before.

`node tests/design/briefs/primary.mjs --runs <dir>` applies it after `pairwise.mjs` has run.

## Repeats per brief per arm

3 on the tune set (pass^3: a headless "just design it" run is unattended). Held-out: 1 repeat per arm after the decision, reported as a check.

## Futility stop

Screen: 1 repeat per arm on the tune set (8 runs per arm). Drop the change at the screen if any of: after referee pass rate is 10 points or more below before (twice the margin); after wins 35% or less of the blind comparisons (15 points under 50%, three times the margin); after mean cost per run is more than 10% above before (rule (d) needs the after mean to be lower; a 1-repeat mean of 8 runs per arm is noisy, so only a clear rise stops the change at the screen); after draws at least one more failing colour pair per run on average. `primary.mjs --screen` applies it. Every other result goes on to the full repeats.

## Secondary outcomes

- Pass^3 per brief (all three repeats pass K1), per arm.
- M1 problem counts, M3 pages per run, turns per run, and the agent prompt lengths (record as a covariate, per §8.2).
- Reviewer findings the run left open in its closing account, read by a person.
- Held-out results.

## Known limits

- **TOST with this n almost never shows equivalence on preference.** With 8 briefs and a judged outcome, the 90% interval of the win share is likely 25–35 points wide, so rule (b) passes only when the after arm is clearly preferred. A ±5-point equivalence margin on a judged preference needs several hundred paired comparisons. The rule is written as the plan asks; the lead should read a (b) failure with a wide interval as "not shown", not "worse", and decide whether to buy more briefs or loosen the margin before the lock.
- Referee pass is likely near 100% in both arms, because the skill itself runs the checker and fixes what it finds; then (a) passes trivially and says little. M2 and the preference carry the quality signal.
- The judge reads code, not rendered pictures; a layout fault visible only on screen is not seen. The skill's own screenshot step depends on a browser being available in the run, which may differ between machines.
- Cost is high: about $8–20 per run (inferred), so the full tune set is roughly 48 runs, $400–960, plus judge calls. The plan's 3 briefs would cost a quarter of that but give no usable interval.
- M2 counts only rules that set colour and background together; text that takes its background from a parent is not counted.
- One product shape (list-based apps in five skins); briefs for marketing pages, dense data tables, or native mobile platform differences are not covered.
- The seeded-direction input that A29 adds for S30 is not exercised here.

## Lead notes added before the lock (2026-12-14)

- The 1-repeat screen run of each arm counts as repeat 1 of the tune repeats.
