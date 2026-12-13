# tests/

Scratch space for skill outputs and gate fixtures produced while testing the erfana plugin locally.

## Layout

```
tests/
├── cut-waste/           – session-log scanner fixtures run by Gate 21
├── design/              – checker fixtures replayed by Gate 20
├── gate-02-fixtures/    – frontmatter-detector fixtures replayed by Gate 2
├── hooks/               – verify-completion + guard fixtures replayed by Gate 16
├── <skill>/             – golden cases (`cases.md`) where the skill has them, fixtures, and dated run records for one skill, for example `issue/`, `backlog/`, `skill/`
├── prove-it-log/        – log-checker fixtures run by Gate 22
├── prove-it/            – sample jobs with planted gaps, answer keys, runner, and scorer for `erfana:prove-it`
└── finding-verifier/    – fixture plan, findings, and dated run records for the `finding-verifier` agent
```

## Convention

- One subfolder per skill or gate. Drop your run outputs anywhere underneath.
- Naming inside a subfolder is freeform – use `YYYY-MM-DD-<slug>/` if you want to keep parallel runs side by side.
- Treat the entire tree as ephemeral. Anything here can be deleted at any time.

## Git policy

Nothing here is locally ignored – every artifact you produce is visible to `git status` and can be committed. The repo-root `.gitignore` still applies (`.DS_Store`, editor cruft), but no `tests/`-specific exclusions are in effect.

## Not for

- Automated test suites of the plugin's behaviour – there are none (verification is done via `scripts/run-all-gates.sh` against source; the fixtures below are inputs to those gates, not a test suite of their own).
- Anything that should be reviewed in a PR – gate fixtures are the exception: `tests/cut-waste/`, `tests/design/`, `tests/gate-02-fixtures/`, and `tests/hooks/` are read by CI and must be committed.
