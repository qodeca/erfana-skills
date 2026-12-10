# Gate 2 model pin fixtures

Pins `model_pin_problem()` in `scripts/run-all-gates.sh` both ways. Every file under `*/valid/` must pass and every file under `*/invalid/` must fail.

- `agent/` – an agent may not carry a `model:` line at all, `inherit` included: on Claude Code `inherit` outranks `CLAUDE_CODE_SUBAGENT_MODEL`.
- `skill/` – a skill may omit the field or write `inherit`; any other value fails.
