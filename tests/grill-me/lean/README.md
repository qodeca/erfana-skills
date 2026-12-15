# grill-me lean – simulated-owner suite

Measures whether `erfana:grill-me` keeps decisions with whoever made them, using a simulated owner. **Every number is an upper bound** (see PREREG.md). Opt-in and paid; not part of `scripts/run-all-gates.sh`.

`tests/agents/run.mjs` runs one headless turn, and grill-me needs many, so this suite has its own driver.

| File | What it does |
|---|---|
| `drive.mjs` | Runs interviewer sessions turn by turn (`claude -p --resume`) against a simulated owner (`claude -p`, no plugin, no tools); saves `<case>.<label>.<rep>.json` (transcript, costs, stop reason) and the interviewer stream log |
| `score.mjs` | One blind judge call per session (cached as `.judge`), then counts the primary outcome, co-primary, secondaries and guards, and applies the decision rule |
| `gen-leans.mjs` | Draws each owner's leans and delegations from the key's seed; `--check` proves the keys match |
| `cases/`, `held-out/cases/` | Plan workspaces; `_plan.md` is pasted into the first message and removed from the workspace |
| `keys/`, `held-out/keys/` | Owner profiles (never copied into a workspace) |

```bash
node tests/grill-me/lean/gen-leans.mjs --check
node tests/grill-me/lean/drive.mjs --ref <pinned-develop> --label before --out .local/evals/grill-lean --repeat 1
node tests/grill-me/lean/drive.mjs --ref <after-commit>   --label after  --out .local/evals/grill-lean --repeat 1
node tests/grill-me/lean/score.mjs --runs .local/evals/grill-lean --before before --after after
```

Add `--dry-run` to `drive.mjs` to print the planned session count without spending. Use `--cases gl-01 --repeat 1` for the pilot. Held-out: `--set held-out` on both scripts.
