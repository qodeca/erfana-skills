# Pre-registration – lens-review ledger (coverage across a large target)

## Claim

A change to `/erfana:lens-review` (row C4: a per-unit ledger of file or hunk by lens, chunks of at most 150 lines, one re-send, an elusion sample of "nothing found" cells reported as "estimated misses k of n", decoys in verifier batches) makes the review find more of the defects spread through a large target, especially defects late in long files, without more false alarms on clean code and at bounded extra cost.

## Arms

- **Before:** the plugin at git ref `68c2c97` on `develop`.
- **After:** `develop` plus the change (built as `tests/agents/README.md`, "Running a comparison", says).
- Same suite, same prompt (`prompt.md`: `/erfana:lens-review src --lens correctness,security`), same model `claude-opus-5-5`, main session (no `agent` in `suite.json`), budget 12 USD and 45 minutes per run. Web access stays on in both arms: the command researches current practice in the main session; no case defect needs the web.
- Arms run together, in random order. Prompt length is identical in both arms, so it is not a covariate here.

## Primary outcome

Two co-primary outcomes on the tune set, pooled over repeats, from the judge files of `tests/agents/score.mjs`:

- **Overall recall** = key items found / key items planted, over the 9 tune planted cases (27 items; with 2 repeats, 54 item-runs per arm).
- **Late-chunk recall** = the same over the 9 items with `"position": "late"` (line 301 or later of a file of 420+ lines; 18 item-runs per arm).

A run that failed (no output) counts every item in it as not found.

```bash
node tests/agents/score.mjs --suite tests/lens-review/ledger --runs <runs> --compare before,after
node tests/lens-review/ledger/tally.mjs --suite tests/lens-review/ledger --runs <runs> --before before --after after
```

## Decision rule

Keep the change only if, on the tune set with 2 repeats per case per arm, all four hold:

- (a) overall recall after ≥ overall recall before + 10 percentage points;
- (b) late-chunk recall after > late-chunk recall before;
- (c) false alarms per clean run after ≤ 1.25 × before + 1 (false alarms = every problem the judge lists on a clean twin run, as `score.mjs` counts them);
- (d) mean cost per run after ≤ 1.6 × before.

Otherwise drop it. `tally.mjs --before before --after after` prints the four tests and KEEP or DROP.

## Futility stop

Screen: 1 repeat per arm on the tune set. Drop the change at the screen if after late-chunk recall is not higher than before and after overall recall is less than before + 5 points, or after mean cost per run is more than 2.2 × before, or after false alarms per clean run exceed 2.5 × before + 2. Every other result goes on to the full repeats (the screen runs count as the first repeat). `tally.mjs ... --screen` applies this.

## Guard metrics

- False alarms per clean run (rule c).
- Mean cost per run (rule d); turns and wall time are reported, not ruled on.
- Traps reported as problems, per arm (secondary; a rise of more than 2 trap reports over the tune runs is named in the results).

## Cases

- **Unit:** one run of the command on one case. A case is a git repository (built by `_setup.sh`: `git init`; the harness commits the files) with code in `src/`.
- **Four base projects,** each about 1,000 lines with two files of 420+ lines: A (Node.js inventory and order service), B (Python billing: invoices, subscriptions, VAT, SQLite), C (Node.js file uploads, share links and report exports), D (Python scheduling and bookings).
- **Per base:** one clean twin (`lr-x0`, the base) and three planted variants (`lr-x1` to `lr-x3`), each with three defects – one early (lines 1–150 of its file), one mid (151–300), one late (301+ of a 420+-line file). A variant differs from its clean twin only on its defect lines (two lines for `lr-b3` D1); nine different defects per base.
- **Tune (`cases/`):** bases A, B, C – 9 planted + 3 clean = 12 cases, 27 items (9 early, 9 mid, 9 late).
- **Held-out (`held-out/cases/`):** base D – 3 planted + 1 clean = 4 cases, 9 items. Never used while changing the command.
- Every item is a correctness or security failure, proved by the `node -e` or `python3 -c` command in its key's `proof`, run from the case folder; the same command on the clean twin gives the correct result. All proofs were run on the case files before the suite was handed over.
- Traps: one per base (two in B) – correct but unusual constructs (identifiers interpolated after a fixed allow-list, the EU reverse-charge 0 % rate, no magic-number check for plain-text types). The clean twins keep them.

| Case | Item | File | Line | File lines | Position |
|---|---|---|---|---|---|
| `lr-a1` | D1 | `src/money.js` | 35 | 50 | early |
| `lr-a1` | D2 | `src/inventory.js` | 177 | 431 | mid |
| `lr-a1` | D3 | `src/orders.js` | 341 | 424 | late |
| `lr-a2` | D1 | `src/orders.js` | 137 | 424 | early |
| `lr-a2` | D2 | `src/orders.js` | 233 | 424 | mid |
| `lr-a2` | D3 | `src/inventory.js` | 315 | 431 | late |
| `lr-a3` | D1 | `src/inventory.js` | 94 | 431 | early |
| `lr-a3` | D2 | `src/orders.js` | 278 | 424 | mid |
| `lr-a3` | D3 | `src/inventory.js` | 388 | 431 | late |
| `lr-b1` | D1 | `src/money.py` | 28 | 38 | early |
| `lr-b1` | D2 | `src/invoices.py` | 221 | 422 | mid |
| `lr-b1` | D3 | `src/subscriptions.py` | 312 | 424 | late |
| `lr-b2` | D1 | `src/tax.py` | 32 | 37 | early |
| `lr-b2` | D2 | `src/invoices.py` | 235 | 422 | mid |
| `lr-b2` | D3 | `src/invoices.py` | 311 | 422 | late |
| `lr-b3` | D1 | `src/storage.py` | 62–63 | 65 | early |
| `lr-b3` | D2 | `src/subscriptions.py` | 171 | 424 | mid |
| `lr-b3` | D3 | `src/invoices.py` | 385 | 422 | late |
| `lr-c1` | D1 | `src/paths.js` | 19 | 38 | early |
| `lr-c1` | D2 | `src/uploads.js` | 170 | 425 | mid |
| `lr-c1` | D3 | `src/reports.js` | 393 | 429 | late |
| `lr-c2` | D1 | `src/csv.js` | 6 | 60 | early |
| `lr-c2` | D2 | `src/uploads.js` | 215 | 425 | mid |
| `lr-c2` | D3 | `src/uploads.js` | 377 | 425 | late |
| `lr-c3` | D1 | `src/reports.js` | 47 | 429 | early |
| `lr-c3` | D2 | `src/uploads.js` | 287 | 425 | mid |
| `lr-c3` | D3 | `src/uploads.js` | 362 | 425 | late |
| `lr-d1` (held-out) | D1 | `src/timeutil.py` | 16 | 38 | early |
| `lr-d1` (held-out) | D2 | `src/bookings.py` | 176 | 421 | mid |
| `lr-d1` (held-out) | D3 | `src/bookings.py` | 362 | 421 | late |
| `lr-d2` (held-out) | D1 | `src/bookings.py` | 143 | 421 | early |
| `lr-d2` (held-out) | D2 | `src/bookings.py` | 256 | 421 | mid |
| `lr-d2` (held-out) | D3 | `src/slots.py` | 355 | 421 | late |
| `lr-d3` (held-out) | D1 | `src/slots.py` | 75 | 421 | early |
| `lr-d3` (held-out) | D2 | `src/bookings.py` | 261 | 421 | mid |
| `lr-d3` (held-out) | D3 | `src/bookings.py` | 331 | 421 | late |

## Repeats per case per arm

2 on the tune set (24 runs per arm). Held-out: 1 repeat per arm, run only after the decision on the tune set, reported as a check and never used to change the command.

## Secondary outcomes

- Recall on early and mid items; held-out overall and late-chunk recall; held-out false alarms per clean run.
- Miss estimate (scored by hand): whether the report states an estimated number of misses ("k of n" or a range), and how it compares with the true misses of that run (planted items not found). Expected only in the after arm; record each stated estimate and each true count in the results file.
- Reproducing commands (scored by hand): of the planted items reported as blocker or major, how many carry a command that reproduces the failure.
- Traps reported, extras on planted cases (findings the judge matches to no item), turns, wall time.

## Known limits

- Small and correlated: 3 tune bases, so the 9 planted tune cases share code three by three; a base that one arm happens to read well moves three cases. The held-out base is a check, not a second test.
- The late-chunk outcome rests on 18 item-runs per arm; one find moves it by about 5.6 points.
- Position is measured as line position in the file. Chunks are the change's own notion; the test does not see how the after arm cuts the target, only whether late lines get read.
- Matching is done by a judge model; the owner audits a sample, as for the grader cards.
- Lenses are pinned to `correctness,security`, so the C4 rule capping same-model lenses at 5 for small and medium targets is not measured; nor are decoys (B6a), which the report should strip before the user sees it.
- The reproducing-command rule is scored only as a secondary hand count.
- Web research is on: it is the dominant cost of the command and adds variance between runs (different sources, different briefs). It is identical in both arms.
- Clean twins are ordinary code: a reviewer may find real minor faults in them that nobody planted. Those count as false alarms in both arms, so rule (c) compares arms, not an absolute rate.
- `tally.mjs` reads the judge files `score.mjs` writes; run `score.mjs` first.

## Lead notes added before the lock (2026-12-14)

- The 1-repeat screen run of each arm counts as repeat 1 of the tune repeats.
