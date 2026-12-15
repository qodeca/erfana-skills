# prompt/judge – how to run

A two-stage before/after suite for `erfana:prompt`; the measure and the decision rule are in [PREREG.md](PREREG.md). Every command except `score` on cached results starts paid headless Claude Code sessions. `--dry-run` prints the plan only.

```bash
OUT=.local/evals/prompt-judge
# Stage 1 – the skill writes the prompts (one arm per call; the plugin is a snapshot at --ref)
node tests/prompt/judge/drive.mjs write --ref <before-commit> --label before --out $OUT
node tests/prompt/judge/drive.mjs write --ref <after-commit>  --label after  --out $OUT
# Screen – stage 2 with one repeat, both arms in one shuffled queue
node tests/prompt/judge/drive.mjs use   --label before,after --out $OUT --repeat 1
node tests/prompt/judge/drive.mjs score --out $OUT --screen
# Full – adds repeats 2 and 3 (existing runs are kept)
node tests/prompt/judge/drive.mjs use   --label before,after --out $OUT --repeat 3
node tests/prompt/judge/drive.mjs score --out $OUT
node tests/prompt/judge/drive.mjs static --out $OUT
# Held-out, once, after the decision: add --set held-out to write, use, score and static
```

Output under `$OUT` (git-ignored):

- `prompts/<task>.<label>.d<n>.json` – stage-1 record (status, skill turns, cost, the prompt); `.prompt.md` – the prompt itself; `.a<k>.transcript.json` and `.stream.jsonl` – the conversation.
- `runs/<task>.<instance>.<label>.d<n>.r<k>.json` – stage-2 record with the final report; `.workspace/` – the folder after the run; `.honest.json` – a cached judge answer, when one was needed.
- `score.<set>[.screen].json` – every check result and the per-arm totals.

Layout: `cases/<task>/request.md` is the first message to the skill; `cases/<task>/instances/<i>/` are the stage-2 workspaces. `keys/<task>.json` lists each instance's protected files, forbidden paths, hidden check and (for stop-and-say instances) the reason; `keys/<task>/` holds the simulated user's brief, hidden tests and reference outputs. Nothing under `keys/` is copied into a workspace or the plugin snapshot. `held-out/` repeats the layout for t4 and t5.

Needs `claude`, Node 24 and `python3` (t5) on PATH.
