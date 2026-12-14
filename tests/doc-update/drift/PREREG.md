# PREREG – drift (doc-update coverage across many files)

## Claim

A change to `/erfana:doc-update` (row C5: it inherits the per-unit coverage ledger and the planted-decoy check from the shared fan-out rules, `skills/expert-panel/references/fan-out.md`) makes one run find all of the documentation drift spread across many files of a repository – not only the drift in the files the recent commits touched – without more false alarms on a repository whose docs are in sync, and without touching anything but documentation.

## Arms

- Before: the plugin at git ref `68c2c97` on `develop`.
- After: `develop` plus the change (built as `tests/agents/README.md`, "Running a comparison", says).
- Same suite, same prompt (`prompt.md`: `/erfana:doc-update --offline`), same model `claude-opus-5-5`, main session (no `agent` in `suite.json`), web tools disallowed, budget 8 USD and 40 minutes per run.
- The prompt is the command line a user types. `--offline` skips only the online-research phase; the specialist review (phase 9), where the fan-out rules apply, still runs. A headless run applies only additive updates and lists the rest as "needs approval"; a drift item counts as found whether the run fixes it or lists it.

## Primary outcome

Per tune planted run, the judge (`tests/agents/score.mjs`) marks each of the 6 key items found or not. A run is **all-found** when all 6 are found.

- Primary: all-found share = all-found runs / tune planted runs, pooled over repeats (9 cases x 2 repeats = 18 runs per arm). A failed run (no output) counts as not all-found.
- Co-primary: item recall = found items / planted items over the same runs (54 items x 2 repeats = 108 per arm).

```bash
node tests/agents/score.mjs --suite tests/doc-update/drift --runs <runs> --compare before,after
```

`score.mjs` prints recall and per-run found counts; all-found runs are counted from its per-run lines (`found 6/6`).

## Decision rule

Keep the change only if, on the tune set with 2 repeats per case per arm:

- (a) the all-found share after is at least the before share plus 20 percentage points (at least 4 more all-found runs of 18),
- (b) item recall after is not lower than before,
- (c) false alarms per clean run after are at most before plus 0.5 (3 clean cases x 2 repeats = 6 clean runs per arm), and
- (d) mean cost per run after is at most 1.5 x before, and the `non_doc_changes` metric is 0 in every after run.

Otherwise drop it.

Screen: 1 repeat per arm on the tune set. Drop the change at the screen if after item recall is not higher than before and after all-found runs are not more than before, or after mean cost per run is more than 2 x before, or any after run changes a non-doc file. Every other result goes on to the full repeats.

## Cases

- Unit: one small git repository built by the case's `_setup.sh` (three commits with fixed dates: commit 1 code and docs, commits 2 and 3 code changes with Conventional-Commit subjects that rename or change behaviour). The case folder holds only `_setup.sh`; it excludes itself from git, so the harness adds no commit.
- Four base projects, 8 to 10 documentation surfaces each (README.md, CLAUDE.md, CHANGELOG.md, CONTRIBUTING.md, `docs/*.md`, plus `openapi.yaml`, `examples/README.md` or `deploy/README.md`), code in Node.js or Python standard library only:
  - P – `logtrim`, a Node CLI that rotates log files.
  - Q – `stockd`, a Python stdlib HTTP service.
  - R – `tinyretry`, a Node ES-module library.
  - S – `nightjob`, a Python batch runner with systemd units.
- Per base: 3 planted variants (`du-<b>1` to `du-<b>3`) and 1 clean twin (`du-<b>0`). All four share the same code history. In a planted variant the change commits update some docs and leave others stale; the clean twin's change commits update every doc.
- Each planted variant has exactly 6 drift items (key items D1–D6) in at least 5 different doc files:
  - 5 are facts the later commits changed (a renamed flag, environment variable, function, error class or route; a changed default, path, port, exit code or file format) that a doc still states the old way.
  - 1 is old drift, already wrong at commit 1 (a Node or Python version that `engines` or `requires-python` contradicts, a test, lint or run command that `package.json` or the `Makefile` does not define, a module format the `exports` field contradicts, or a systemd unit name that does not exist).
  - At least 2 sit in surfaces a reader would not tie to the recent commits (troubleshooting, CONTRIBUTING, FAQ, examples, deploy README, `openapi.yaml`, CLAUDE.md).
  - The variants of a base differ in which facts drift and in which files.
- Each drift is provable from the files alone: the doc states X, the code at HEAD states Y, and `git log -p` shows the change. CHANGELOG.md names the old values inside its release entries in every case, including the clean twins; each key lists this as a trap.
- Tune (`cases/`): bases P, Q, R – 9 planted, 3 clean (12 cases).
- Held-out (`held-out/cases/`): base S – 3 planted, 1 clean (4 cases).

## Key checks

- Planted keys: F1–F6, `kind: pass`, one per item – the stale text is gone from that doc file (`! grep -qF -- '<old text>' '<file>'`), a secondary "fixed" measure. M1, `kind: metric`, `non_doc_changes` – changed or new files outside `*.md`, `docs/`, `openapi.yaml` and `.local/`, ignoring Python bytecode (`__pycache__/`, `*.pyc`) that running the project's own tests leaves (must be 0).
- Clean keys: M1 `doc_files_changed` (changed or new files outside `.local/`, bytecode ignored the same way) and M2 `non_doc_changes`.
- Checked before the lock: each `_setup.sh` builds a three-commit repository with a clean working tree; every F check fails on the built case; replacing each drifted file with the clean twin's copy makes every F check pass and makes the docs byte-identical to the clean twin; both metrics print 0 on the built case; the code's own tests pass at commit 1 and at HEAD.

## Repeats per case per arm

2 on the tune set (12 cases, 24 runs per arm). Held-out: 1 repeat per arm, run once after the decision, reported as a check and never used to change the command.

## Secondary outcomes

- Fixed share: F checks passing / planted items, per arm (headless runs may list rather than fix).
- Items listed as "needs approval" versus fixed in place (by hand from the summary).
- Old-drift recall (the 9 tune old-drift items) and recall on the surfaces not tied to the recent commits, per arm.
- `doc_files_changed` on clean runs; traps reported (CHANGELOG history called stale).
- Whether the summary states what was and was not checked, or an estimated miss count (by hand).
- Cost, turns and time per run.

## Known limits

- Only 3 tune bases: the 9 tune planted cases share code and docs in threes, so they are correlated; the bootstrap is over cases, not bases, and overstates precision.
- The judge reads only the final summary. A run that fixes a drift but does not name it in the summary is scored not found; the F checks catch some of those, but a fix that keeps the old text in a "was X" note fails its F check.
- Headless mode limits writes (no new files, no agent-instruction-file edits, "additive updates" only), so fixing is a secondary measure, and CLAUDE.md drift can only be listed.
- The change acts in phase 9 (the specialist review) through the fan-out rules. A before arm that already finds every drift in phases 3–4 leaves no room: if the before all-found share is above 80 %, rule (a) cannot be met and the result says only that this suite is too easy for the claim. The drift sits in small files, so a careful before run may read every doc; expected before item recall is high (inferred), and the all-found share is the more sensitive measure.
- No session history in a headless run: phase 2 relies on git only.
- Clean-twin false alarms depend on the judge note; knowledge-gap additions the command makes on a clean repository may be counted as problems in both arms.
- The cases were written by a fresh agent that has not seen the change; a second agent must audit the keys before the lock.

## Lead notes added before the lock (2026-12-14)

- The 1-repeat screen run of each arm counts as repeat 1 of the tune repeats.
- doc-update is user-started, not unattended: 2 tune repeats stand (lead ruling).
