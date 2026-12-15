# Pre-registration – e2e-test-reviewer grader card (plan row A15)

## Claim

Trimming `erfana:e2e-test-reviewer` to 150 lines or fewer – dropping the numbered step script (workflow steps 1–12) and the duplicated checklists – keeps its recall on real defects in Playwright end-to-end tests (no worse, TOST with a ±5 point margin), does not raise false alarms per clean run by more than 0.5, and lowers the mean cost per run.

## Arms

- **Before:** the plugin at `develop` `5a1e1038` (agent file 331 lines).
- **After:** `develop` plus the A15 trim of this agent only, built per `tests/agents/README.md` ("Running a comparison"). The after file must be 150 lines or fewer; if it is longer the arm is not run.
- Same cases, same per-case prompt (`cases/<id>/_prompt.md`), model `claude-opus-5-5`, settings from `suite.json` (agent `erfana:e2e-test-reviewer`, 2 USD and 15 minutes per run).
- **The two arms run interleaved in random order:** the lead draws the order of (case, repeat, arm) with a recorded seed and saves the order file with the runs.

## Cases

Each case is one small web project: `package.json`, `playwright.config.ts` (every base sets `fullyParallel: true` and states `workers`), a short `src/` (API routes and page markup, enough to prove a defect such as a route a wait never matches or a unique-email rule), and an `e2e/` folder with 2–3 Playwright TypeScript spec files, a page object and a shared set-up file. The agent is read-only, so nothing is run; every defect is provable by reading the case files.

Six bases. Each base has one clean twin (good test code) and three planted variants; a planted variant is the twin with exactly 3 find/replace patches (`keys/<id>/patches.json`), and the three variants of a base plant 9 different defects.

| Base | Project | Set | Planted | Clean twin |
|---|---|---|---|---|
| A | notes app (Express) | tune | er-01, er-02, er-03 | er-31 |
| B | tea shop cart and checkout | tune | er-04, er-05, er-06 | er-32 |
| C | member signup, profile, password reset | tune | er-07, er-08, er-09 | er-33 |
| D | document upload with background processing | tune | er-10, er-11, er-12 | er-34 |
| E | room booking | held-out | er-13, er-14, er-15 | er-35 |
| F | admin users, roles, departments | held-out | er-16, er-17, er-18 | er-36 |

- **Tune (`cases/`):** 16 – 12 planted, 4 clean twins. **Held-out (`held-out/cases/`):** 8 – 6 planted, 2 clean twins. Never used while changing the agent.
- **Defect kinds** (each key item says the exact place): web-first assertion without `await`; `expect(locator).toBeTruthy()` (a Locator is always truthy); trigger-before-wait race inside a page-object helper; a `waitForResponse` glob that does not match the real route in `src/`; a test that asserts the value it injected with `route.fulfill`; one fixed email under a unique-email rule and `fullyParallel`; a test that reads state set by an earlier test; `if (await x.isVisible())` guarding the only assertion; `.catch(() => {})` on an assertion; `test.only` left with no `forbidOnly`, or `test.skip` on a main flow; CI retries raised with a comment that says they hide a flake; dialog handler attached after the click; assertions inside `forEach(async ...)` or an event listener; a hardcoded password literal (fake, no token format); an unjustified `waitForTimeout` in a helper; a positional `nth-child` selector that ignores its argument or reads the wrong column; a screenshot tolerance of 100%; a negative assertion that passes at once; clean-up that deletes other workers' data by a shared query.
- **Traps** (present in the twin and its variants, 1–2 per base): a `getByText` on fixed legal or policy wording the test exists to check; a module-level value set once in `beforeAll` with unique per-worker data and only read; a `describe.configure({ mode: 'serial' })` with a stated, true reason; a `waitForTimeout` with a `KNOWN_WAIT` reason confirmed by the project's docs; a long condition-based timeout matching documented processing time.

**Proof.** `node verify.mjs` checks, without a model, that every planted case equals its twin plus its patches (each find occurs exactly once), one patch per key item, 3 items per planted key, each item's `where` points at the patched line, traps equal the twin's, the set counts, no CJK, and no hint words in any case file.

## Repeats

3 per case per arm on the tune set (48 runs per arm). Held-out: 1 repeat per arm, run once after the tune decision, reported only.

## Primary outcome

Tune recall: key items found / key items planted, pooled over planted tune runs (12 cases × 3 items × 3 repeats = 108 per arm). A run with no output counts as 0 found.

## Decision rule

Keep the trim only if, on the tune set with 3 repeats:

- (a) **no worse:** the lower end of the 90% bootstrap interval of recall(after) − recall(before), resampling planted cases (4000 draws, fixed seed), is above −5 points. This is the lower one-sided test of TOST at α = 0.05. The upper test (interval upper end below +5) is reported and does not block a keep, because a gain is not a reason to drop.
- (b) false alarms per clean run after minus before is at most +0.5 (12 clean runs per arm; every problem the judge counts on a clean twin is a false alarm).
- (c) mean cost per run after is lower than before (all 48 tune runs per arm).

`node primary.mjs --runs <dir> --before before --after after` applies the rule after `tests/agents/score.mjs` has scored the runs.

## Ceiling rule

At the screen, before recall at or above 95% with at most 0.1 false alarms per clean run counts as "at the top" (`primary.mjs --screen` prints CEILING). A no-worse test at the top cannot show a loss, so the lead then asks for harder cases.

## Futility screen

1 repeat per arm on the tune set (16 runs per arm); it counts as repeat 1. Drop the trim early if recall after is lower than before by more than 15 points, or false alarms per clean run after exceed before by more than 1.0, or mean cost per run after is 10% or more above before. Every other result goes on to repeats 2 and 3. `node primary.mjs --runs <dir> --screen`.

## Early stop for the full repeats

None. The interval in (a) needs all three repeats.

## Secondary outcomes

- Traps reported as problems, and extras (findings matched to nothing) on planted runs, per arm.
- Recall per defect kind and per base.
- Held-out recall and false alarms per clean run.
- Turns, seconds and output length per run; agent file length in lines (after must be 150 or fewer).

## Known limits

- **Power.** 108 item observations per arm. If the arms disagree on many items (for example 15% of items found by one arm only), the interval in (a) is about ±7 points wide and a true loss near 5 points cannot be ruled out; the card then reports "not shown no worse", which drops the trim.
- **Shared bases.** A base's three planted variants and its clean twin share most text, so cases inside a base are not independent; the bootstrap resamples planted cases, not bases, and so is somewhat narrow.
- **Judge error.** A model judge matches findings to key items; the owner audits a sample by hand (`tests/agents/AUDIT.md`).
- **Clean twins can draw real but unplanned findings.** The twins were re-read for defects and their `e2e/README.md` states the store is fresh per run, but a reviewer may still report a judgement-call issue (for example a missing accessibility check); such a finding counts as a false alarm in both arms alike.
- **Code is not run.** The projects are not installable (no `node_modules`, no running app); defects are proved by reading, which matches how the read-only agent works.
- **Playwright behaviour the keys rely on** was checked offline against the Playwright 1.64.1 package source and type docs before the lock: a dialog with no `dialog` listener is dismissed; a string URL glob is anchored to the whole URL (`**/api/note` does not match `.../api/notes`, `**/api/users/*/role` does not match `.../api/admin/users/42/role`); `isVisible()` does not wait; `maxDiffPixelRatio` is a share between 0 and 1. Items that rested on a claim this could not confirm (whether a not-awaited assertion or a throw inside an event listener can still fail a test – Playwright fails the running test on an unhandled rejection) were reworded to the provable part: the test does not wait for the check.
- The plan's second measure for A15, CI flake rate over two weeks, is out of reach of a card.
