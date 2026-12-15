# tests/

Gate fixtures, golden cases, and run records of the erfana plugin, plus scratch space for local test runs.

## Layout

```
tests/
├── cut-waste/           – session-log scanner fixtures run by Gate 21
├── design/              – checker fixtures replayed by Gate 20
├── gate-02-*/           – frontmatter-detector fixtures replayed by Gate 2 (three folders)
├── hooks/               – verify-completion + guard fixtures replayed by Gate 16
├── <skill>/             – golden cases (`cases.md`) where the skill has them, fixtures, and dated run records for one skill, for example `issue/`, `backlog/`, `skill/`
├── prove-it-log/        – log-checker fixtures run by Gate 22
├── report-text-metrics/ – text-metrics fixtures run by Gate 23
├── prove-it/            – sample jobs with planted gaps, answer keys, runner, and scorer for `erfana:prove-it`
├── agents/              – the opt-in eval harness and the agent eval suites (grader cards, before-and-after suites); see `agents/README.md`. Not `agent/`, which belongs to the `agent` skill
└── finding-verifier/    – fixture plan, findings, and dated run records for the `finding-verifier` agent
```

## Convention

- One subfolder per skill or gate. Drop your run outputs anywhere underneath.
- Any folder with `LOCKED.sha256` is locked: never edit a file it lists. Most locked suites run by hand through the `tests/agents/` harness; some ship their own runner (`rc-hooks/*/run.mjs`, `interview/fading/drive.mjs`). See `agents/README.md`.
- Naming inside a subfolder is freeform – use `YYYY-MM-DD-<slug>/` if you want to keep parallel runs side by side.
- Keep what is committed: gate fixtures, golden cases, run records (a dated `YYYY-MM-DD-*.md` summary), and everything in `prove-it/`, whose jobs are locked by `frozen.sha256`. Raw output of a run that is not committed can be deleted at any time.

## Git policy

Nothing here is locally ignored – every artifact you produce is visible to `git status` and can be committed. The repo-root `.gitignore` still applies (`.DS_Store`, editor cruft), but no `tests/`-specific exclusions are in effect.

## Not for

- End-to-end test suites of skill or agent behaviour in CI – there are none (gate fixtures such as `tests/hooks/` check hook behaviour through the gates) (verification is done via `scripts/run-all-gates.sh` against source; the fixtures below are inputs to those gates, not a test suite of their own). The locked eval suites run only by hand, never in CI.
- Raw output of a run. Commit a dated summary instead. Gate fixtures are the opposite case: `tests/cut-waste/`, `tests/design/`, every `tests/gate-02-*/` folder, `tests/hooks/`, `tests/prove-it-log/`, and `tests/report-text-metrics/` are read by CI and must be committed.
