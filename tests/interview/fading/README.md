# interview fading – simulated-user suite

Measures whether `erfana:prompt`, `erfana:raise-the-bar` and `erfana:grill-me` stop asking for facts the cut-waste habit record (`.local/cut-waste/habits.json`) says the user always gives, without losing those facts, without fading a gate, and with "ask me" bringing a question back. **Every number is an upper bound** (see PREREG.md). Opt-in and paid; not part of `scripts/run-all-gates.sh`.

| File | What it does |
|---|---|
| `drive.mjs` | Runs skill sessions turn by turn (`claude -p --resume`) against a simulated user (`claude -p`, no plugin, no tools); both arms in one shuffled queue; saves `<case>.<arm>.<cond>.<rep>.json` and the stream log; appends the order to `order.jsonl` |
| `primary.mjs` | One blind judge call per session (cached as `.judge`), then counts and applies the decision rule |
| `verify.mjs` | Free proof: keys, requests, workspaces, planted records (rebuilt with the real cut-waste scan), and the scoring logic on synthetic sessions |
| `records.mjs` | Builds the valid record, the fallback variants, and the shape check |
| `labels.json` | Fact labels, their `patterns.json` regex, and the regex that finds a label on a line |
| `prompt.md`, `user-rules.md`, `judge.md` | Opening message, simulated-user rules, judge instructions |
| `cases/`, `held-out/cases/` | Workspaces; `_request.md` is the opening request and `_records/` the planted files (both removed from the workspace) |
| `keys/`, `held-out/keys/` | User profiles and fact values (never copied into a workspace) |

```bash
node tests/interview/fading/verify.mjs
node tests/interview/fading/drive.mjs --arms before=5a1e1038 --out .local/evals/fading-ceiling --repeat 1   # ceiling run and driver pilot, before the lock, not scored
node tests/interview/fading/primary.mjs --runs .local/evals/fading-ceiling --screen
node tests/interview/fading/drive.mjs --arms before=5a1e1038,after=<after-commit> --out .local/evals/fading --repeat 1
node tests/interview/fading/primary.mjs --runs .local/evals/fading --screen
node tests/interview/fading/drive.mjs --arms before=5a1e1038,after=<after-commit> --out .local/evals/fading --repeat 2
node tests/interview/fading/primary.mjs --runs .local/evals/fading
```

`drive.mjs` skips sessions already saved, so the second command adds only repeat 2. Add `--dry-run` to print the planned count; `--cases fp-01 --conds R --repeat 1` for a pilot; `--set held-out` on both scripts for the held-out run. `verify.mjs --write` rebuilds `_records/` from the keys.
