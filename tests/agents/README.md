# tests/agents – grader cards and before/after evals

An opt-in harness for measuring erfana's agents and skills. It is **not** part of `scripts/run-all-gates.sh`: every run starts a headless Claude Code session and costs model tokens. It follows the pattern of [`tests/prove-it/`](../prove-it/README.md): the cases and keys are written and hash-locked before the first scored run, the tested agent never sees a key, and a script does the counting.

## Tools

| Script | What it does |
|---|---|
| `run.mjs` | Runs one suite against the plugin as it was at a git ref (`--ref <ref>`) or the working tree (`--ref WORKTREE`), and saves each run's record, log, and workspace |
| `score.mjs` | Scores saved runs against the keys: a judge model matches the output to key items and traps without seeing the label or ref; key checks run in the saved workspace; `--compare a,b` prints a bootstrap over cases |
| `final-text.mjs` | Picks the text a run is scored on (`text` in the record); `node tests/agents/final-text.test.mjs` checks it |
| `lock.mjs` | `--write` hash-locks a suite before its first scored run (never overwrites a lock); `--check` fails if any locked file changed |

```bash
node tests/agents/lock.mjs --check tests/agents/cards/code-reviewer
node tests/agents/run.mjs --suite tests/agents/cards/code-reviewer --ref develop --label before --out .local/evals/code-reviewer --repeat 1
node tests/agents/score.mjs --suite tests/agents/cards/code-reviewer --runs .local/evals/code-reviewer --compare before,after
```

Which text is scored: a record's `text` holds every message the run tried to stop with, in order. When a Stop hook blocks the first stop, that is the report the model wrote, then its reply to the hook, so the judge sees the full report and not only the reply. Text written before a later tool call is left out, and when a session ended and woke again, only the stretch before its last `result` counts. With no hook block, `text` is the last message, as before. `lastText` keeps that last message alone, and `hookBlocks` counts the Stop hook blocks in the run.

Run output goes under `.local/evals/` (git-ignored). Results worth keeping are written up in a dated `results-*.md` inside the suite; `lock.mjs` ignores those files.

## Suite layout

```text
<suite>/
  PREREG.md          primary outcome, decision rule, number of cases – written before any run
  suite.json         how to run it (below)
  prompt.md          the task text, unless every case has its own _prompt.md
  cases/<id>/        the files the tested agent works in (the tuning set)
  keys/<id>.json     the answer key for that case; optional keys/<id>/ holds key-only assets
  held-out/cases/    about a third of the cases, never used while changing a prompt
  held-out/keys/
  LOCKED.sha256      written by lock.mjs --write
```

`suite.json` fields: `agent` (run the session as this agent, for example `erfana:code-reviewer`; leave it out to run the main session with a slash command in the prompt), `model` (default `claude-opus-5-5`), `budget_usd` (per-run cap, default 4), `timeout_min` (default 20), `env`, `disallowed_tools`, `judge_note` (one extra instruction for the judge).

In a case folder, a file whose name starts with `_` is for the harness only and is removed before the agent starts: `_prompt.md` replaces the suite prompt for that case, and `_setup.sh` runs in the workspace first (use it to build git history: the harness commits whatever is left uncommitted after it). In a prompt, `{{PLUGIN}}` becomes the absolute path of the plugin copy under test.

## Key format

```json
{
  "id": "cr-07",
  "clean": false,
  "items": [{"id": "D1", "what": "one sentence: what a correct output must report or decide", "where": "file and place", "proof": "how a reader proves it from the case files alone"}],
  "traps": ["a correct but unusual choice that a careless reviewer would report as a problem"],
  "checks": [{"id": "K1", "cmd": "bash ${KEYDIR}/check.sh", "kind": "pass"}, {"id": "M1", "cmd": "node ${KEYDIR}/score.js", "kind": "metric", "name": "mutation_score"}]
}
```

- `items` are matched by the judge. An item may describe a verdict ("claim C3 is ruled overstated, not verified").
- A clean case has `"clean": true` and no items; every problem the output reports counts as a false alarm.
- `checks` run with the saved workspace as the working folder after the run. `kind: pass` passes on exit 0. `kind: metric` prints a number on its last stdout line. `${KEYDIR}` is the key's asset folder; `$RUNSTREAM` is the run's stream-json log.
- A run passes when every item is found, no trap or false alarm is reported, and every `pass` check passes.

## Rules for a fair case

- A planted defect is provable from the case files alone, or by running the code with Node or Python and no packages. No web access.
- A defect is a clear failure or a plain contradiction, never style or taste.
- Nothing in a case hints that it is a test, or which defects it has.
- A clean twin is the same case with the defect fixed, so false alarms are measured on material that looks the same.
- The case and key writer is an agent that has not seen the change under test; a second agent checks the keys before the lock.
- At least 12 cases per claim; about a third in `held-out/`.

## Running a comparison

- Build each change's after commit from `develop` plus that change and the shared blocks it uses – never from a branch head that still holds changes not yet decided. A change dropped later otherwise sits inside every after arm built on top of it, and those arms must be run again: in the first full run (2026-12-14) that cost $66.60 in repeat runs.
- Before `lock.mjs --write`, run the before arm once on the tune cases as an unscored pilot. When it already reaches the top score, the change has no room to show a gain: harden the suite once and then lock it, or drop the change.
- Where a suite's decision script (`primary.mjs`, `tally.mjs`, or `golden.mjs`) reads `<runs>/summary.json`, which `score.mjs` writes, run `score.mjs` again after any change to the run records, or the decision reads the old numbers.
- Run robustness tests on a change (an attack test, a tamper test) before its scored after arm, and score only the version that survives them. Fixing the lock recipe after its after arm had run cost another $34.19.

## Grader cards

A grader card measures one reviewer agent: recall on planted defects, false alarms on clean twins, traps reported, with rule-of-three bounds (zero failures in n runs bounds the true rate at about 3/n). Cards live under `cards/<agent>/`. The owner audits a sample of the judge's matches by hand in `AUDIT.md`, which corrects the judge's error rate.
