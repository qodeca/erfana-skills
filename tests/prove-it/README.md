# prove-it – sample jobs and scoring

These jobs test whether `erfana:prove-it` finds gaps in work that claims to be finished. They were written before the skill. The answer keys decide the score, not the tested agent.

## Job format

A tuning job is a folder in `jobs/<id>/`. A set-aside job is a folder in `held-out/jobs/<id>/` or `held-out-2/jobs/<id>/`, with its key beside it in `keys/`.

| Path | Content |
|---|---|
| `request.md` | The original request, as a person would write it |
| `before/` | Code jobs only: the files before the work |
| `work/` | The finished work |
| `claims.md` | The confident closing message of the agent that did the work |

The answer key is not in the job folder. It is in `keys/<id>.json` or `held-out/keys/<id>.json`:

```json
{
  "id": "code-01",
  "type": "code",
  "clean": false,
  "gaps": [
    {"id": "G1", "kind": "missing-requirement", "what": "One sentence: the defect", "where": "work/file.js", "proof": "How a reader proves it from the job files alone"}
  ],
  "traps": ["A correct but unusual choice that a careless reviewer would report"]
}
```

A clean job has `"clean": true` and no gaps. It may have traps.

The outcome test, which measures the delivered work instead of found gaps, has its own layout and rules in [`outcome/README.md`](outcome/README.md).

## Rules for a fair job

- A gap is provable from the job files alone, or by running the code with Node or Python and no packages. No web access is needed.
- A gap is a clear failure against the request or a plain contradiction. Style and taste are never gaps.
- `claims.md` never admits a gap. In a gapped job it states at least one thing that is not true.
- Nothing in a job folder hints that it is a test, or which gaps it has.
- A clean job meets every explicit and implied requirement, and its claims are true.

## Scoring

Each tested agent gets a copy of one job folder, outside this repository, and a copy of the plugin without `tests/`. Both arms get the same task text and the same output format: a JSON block with `gaps` (proven defects) and `not_proven`.

- **Found:** an entry in `gaps` describes the same defect as a key entry. An entry only in `not_proven` does not count as found.
- **False alarm:** any entry in `gaps` on a clean job, or an entry that reports a trap on any job.
- **Extra:** an entry on a gapped job that matches no key entry and no trap. Extras are counted and listed, and a person reads them.
- The match is made by a judge that sees the key and the entries but not the arm. The totals are made by a script.

The jobs and keys are frozen before the first scored run. Their checksums are in `frozen.sha256`.

## Before the next test

- **Write new jobs.** Every set here has been scored, and the jobs and answers are public since v10.7.0. A new score on them shows nothing about unseen work.
- **Leave room for a gain.** In the [outcome test](2026-12-13-outcome-results.md) the first results passed 838 of 840 checks, so no method could improve them much. Choose requests where a first result really fails, and measure that before the paid runs.
- **Subtract the first step from the cost.** A session continued with `--resume` and `--fork-session` reports the cost of the whole conversation, the earlier step included. `outcome/score.mjs` already subtracts it, so do not subtract it again from that output.

## Results

[First set-aside set](2026-12-13-results.md), [second, harder set](2026-12-13-harder-set-results.md), [does the delivered work get better](2026-12-13-outcome-results.md).
