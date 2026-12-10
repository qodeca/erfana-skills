# Gate 2 – YAML frontmatter + Claude 5 model patterns (skills + agents)

Walks every `skills/*/SKILL.md` and validates `name`, `description`, description length, and (added v4.2.0+, refined v4.2.1, revised v6.3.0 for the Claude 5 family) model patterns: third-person voice (Anthropic-required per skill-creator/SKILL.md), combined description+when_to_use ≤1,536 chars (Anthropic-documented truncation limit per the [Claude Code skills documentation](https://code.claude.com/docs/en/skills)), the plugin-convention ≥3 quoted activation phrases heuristic, and reasoning-display instructions.

From v4.0.0 onward also walks `agents/*.md` (when the directory exists) and enforces the agent-name invariant: `name` field must equal the filename basename minus `.md`. From v4.2.0 onward also warns when skill-owned checking agents (`ms-*` until v9.0.0) lack the `effort` field (Section 13.1) and when any agent body declares deprecated APIs (Section 13.3/13.4). From v6.3.0 to v10.4.0 it also warned when those agents lacked the `model` field (Section 13.2); since v10.5.0 a `model` line is a hard failure instead (see Hard FAILs). From v6.3.0 onward it also warns when instructional prose tells a model to surface its internal reasoning (Section 12.7 / 13.5 – trips the `reasoning_extraction` refusal classifier on current Claude models; `stop_reason: "refusal"`, and a fallback model does not retry it).

## Implementation

The implementation lives in two places – this doc intentionally carries **no verbatim code copy** (the previous copy drifted twice; a pointer cannot drift):

- `scripts/run-all-gates.sh` – the `=== Gate 2 ===` block (frontmatter checks, scan orchestration) and the `=== Gate 2 — reasoning-display detector fixtures ===` block (fixture replay).
- `scripts/_lib/gate2_detector.py` – the shared reasoning-display detector (`REASONING_DISPLAY`, `NEGATION_CONTEXT`, `ALLOW_RE`, fence tracking, `scan()`), imported by both blocks so the gate and its fixtures always run identical code.

### Scan surface (v6.3.0)

Frontmatter checks: `skills/*/SKILL.md`, plus the agent rules on `agents/*.md` and on any nested `skills/*/agents/*.md` (none ship today).

Reasoning-display sweep additionally covers part of the instructional-prose surface: `skills/*/agents/*.md`, `skills/*/references/*.md`, `skills/*/templates/*.md`, `skills/*/guides/*.md`, `skills/*/validation/*.md`, `skills/*/examples/*.md`, and `commands/*.md`. Full file text is scanned, so reported line numbers are absolute.

**What the sweep excludes.** The list is a fixed glob set, not a walk of every `.md` under `skills/`. Outside it: any singular `skills/<name>/reference/*.md` spelling; `skills/<name>/phases/*.md` and `operations/*.md`, which have no glob at all (no shipped skill uses them since `issue` was rebuilt as a brief); and any file nested one level deeper than a listed glob, e.g. `skills/issue/templates/{create,implement}/*.md`. Instructional prose in those files is not scanned for reasoning-display phrasings. The full singular/plural map is in the layout reference at the top of [`../verification-gates.md`](../verification-gates.md).

### File-handling hygiene (v6.3.0)

Files are read with explicit `encoding='utf-8'` inside try/except (unreadable file → FAIL line, gate continues – matches Gate 1's convention); frontmatter that parses to a non-mapping → FAIL.

## Pass criteria

Every sub-skill and (when present) every agent prints with its name; the fixture block prints its PASS line; no FAIL lines.

**WARN-only checks** (do not block CI; Section 12 stays soft-blocking except 12.7's checklist-level BLOCKING status – the gate emits WARN to allow incremental fix-up):

- Description >500 chars (legacy soft warn from v4.0+)
- Skill description uses first-person voice (`I can help`, `You can use`, `I'll help`) – rewrite to third-person (Section 12.1)
- Combined `description` + `when_to_use` >1,536 chars (Anthropic-documented truncation limit)
- `when_to_use` block has fewer than 3 quoted activation phrases (recommended ≥3, Section 12.2)
- Skill, agent, command, or reference prose instructs reasoning display – Section 12.7 / 13.5 (v6.3.0)
- Stale `gate2-allow` suppression comment covering no match (v6.3.0)
- A skill-owned checking agent (name starts with a skill prefix – `agent`, `skill`, `article`, `report`, `spec`, `issue`, `fact-checking`, `lens` – and ends in `-reviewer`, `-checker`, `-validator`, or `-verifier`) missing `effort` (Section 13.1), declared per the effort table in `skills/agent/references/agent-standard.md` section 7
- Agent body contains a deprecated API reference at YAML-key syntax: `temperature:`, `top_p:`, `top_k:` (400 on Claude Opus 4.7 and later), `budget_tokens:` (unsupported on Claude 5 models; Haiku 4.5 exempt) – Section 13.3/13.4, hard-blocking semantically; gate emits WARN to allow incremental fix-up

**Hard FAILs** (block CI):

- Missing `name` or `description` frontmatter field; frontmatter absent or not a YAML mapping; unreadable file
- Agent `name` does not match filename basename minus `.md`
- A `model` line in an agent, `inherit` included, or a skill `model` other than `inherit` (v10.5.0, Sections 12.5 / 13.2). Qwen Code sends a pinned alias such as `opus` to the user's provider unchanged; a non-Claude provider rejects it with a 400 and the agent never starts. An agent omits the line because on Claude Code `inherit` outranks `CLAUDE_CODE_SUBAGENT_MODEL`. Pinned by `tests/gate-02-model-fixtures/{agent,skill}/{valid,invalid}/`.
- An agent lists a tool the capability map in `scripts/_lib/host_matrix.py` does not know (v10.6.0). Every tool must map to read, web, write, shell, agent, or other, in Claude or Qwen names, so the pool check below cannot be fooled by a new name.
- A read-only pool is broken (v10.6.0). `commands/lens-review.md`, `commands/doc-update.md`, and `skills/expert-panel/SKILL.md` must each carry an `<!-- erfana:read-only-pool: a, b -->` comment, and every agent named there must exist and hold only read and web tools – as written and as Qwen converts them (`Bash` -> `Shell`, `Write` -> `WriteFile`). An agent with no `tools:` line inherits every tool and fails. A built-in self-test (`CAPABILITY_CASES`) runs the classifier over the same tools in each vocabulary and fails on any disagreement.
- Agent prompt does not open with the top 1% bar: the first prose line of the body (after HTML comments, `#` headings, and a leading `<context>` tag) must start with `You work at the level of the top 1% of`, and the rest of that paragraph – or the next paragraph or list when the sentence stands alone – must carry at least eight words saying what that level means for the job. Abbreviations (`e.g.`, `i.e.`) and ellipses do not end a sentence. Pinned by `tests/gate-02-top-bar-fixtures/{valid,invalid}/` (house rule; `skills/agent/references/agent-standard.md` section 6)
- **Any detector-fixture mismatch** – a false positive on `tests/gate-02-fixtures/valid/*.md`, a missed detection from `tests/gate-02-fixtures/invalid/expected.txt`, or an unexpected extra detection. The fixture contract is hard even while the production rule stays WARN.

## Detector design (guards against false positives and false negatives)

Per-line escapes, applied in order (see `gate2_detector.py` docstring):

1. **Fenced code blocks** (``` / ~~~) are skipped – sample content, not authored instruction.
2. **Backtick spans stripped** before matching; an odd backtick count treats the whole line as prose (fails open toward detection). Even-segment joining uses a space separator so text cannot be glued across a removed span.
3. **Negation context** evaluated on the stripped text: `\b`-anchored rule-definition markers (`MUST NOT`, `never`, `reject`, `Grep`, …) suppress the line. Anchoring prevents substring suppression ("never" no longer hides inside "whenever", "drop" inside "dropdown").
4. **Explicit suppression**: `<!-- gate2-allow: reasoning-display -- <reason> -->` on the same or preceding line. Allow-comments that cover no match are reported stale (Ruff `noqa`/RUF100 model: suppress narrowly, detect stale suppressions).

The phrase regex requires a self-referential determiner (`your`/`its`/`internal`) after a display-verb, so output-evidence prose ("Explain the reasoning behind each severity rating", "state the design rationale") does not match; author-filled `<critical_thinking>` blocks pass because their content does not use the imperative shape. The `DEPRECATED_API` regex matches YAML-key syntax at line start only, so backticked detection regexes (e.g. in `agents/skill-reviewer.md`) do not match.

## Fixtures

`tests/gate-02-fixtures/valid/*.md` – the false-positive regression suite (rule definitions, backticked mentions, fenced code, `<critical_thinking>` content, allow-comments, output-evidence prose): must produce zero findings. `tests/gate-02-fixtures/invalid/*.md` + `expected.txt` – every accepted violation phrasing plus escape-abuse lookalikes: detections must equal the manifest exactly. Regenerate `expected.txt` only after deliberately reviewing detector changes.

## Reference

- `skills/skill/references/skill-standard.md` – the skill rules, with a rule index mapping 7.4 and 12.1–12.7 to their sections
- `skills/agent/references/agent-standard.md` – the agent rules (13.1–13.5), including the model rule, the effort table, and the top 1% bar
- `skills/skill/references/claude-5-patterns.md` – current pattern reference for what this gate detects

## Cross-host frontmatter rules (v7.1.0)

These are `FAIL`, not warnings, because each one makes a skill or an agent silently absent on Qwen Code – a missing capability, not a style nit.

| Rule | Failure mode on Qwen |
|---|---|
| Agent `name` at most 50 characters | The converter drops the agent with no error. |
| Agent `name` identifier-shaped (`[A-Za-z0-9_-]+`) | Same. |
| Agent `name` not a reserved word (`self`, `system`, `user`, `model`, `tool`, `config`, `default`, `main`) | Same. Read from `QWEN_RESERVED_AGENT_NAMES` in `scripts/_lib/host_matrix.py`. |
| Skill `allowed-tools` / `argument-hint` is a string, not a YAML flow sequence | Qwen's agent-plugin skill parser throws `"Agent Skills allowed-tools must be a string."` and the caller skips the **entire skill**. That parser is reached only for a manifest declaring format `agent-plugins-v1`; erfana installs as format `qwen`, so the flow shape is latent on **both** hosts today - one upstream change from silently deleting a skill. `argument-hint` is weaker still: Qwen ignores a non-string rather than throwing. Both stay `FAIL` because a string costs nothing. |
| `skills/fact-checking/SKILL.md` keeps `disable-model-invocation: true` | Not a host rule – a `CLAUDE.md` hard constraint that had no enforcement. Fact-check runs are user-requested only. |

No gate checks agent description length – not even as a warning. Qwen's `SubagentValidator` only *warns* over 1,000 characters ("consider shortening for better readability") and never rejects; the one hard cap is 1,024 characters for *skill* descriptions. Plugin-root agent descriptions are kept far below that anyway: Claude Code lists every agent description in every session, so they follow the calm, short style in `skills/agent/references/agent-standard.md` (≤300 characters for user-facing agents, ≤160 for skill-internal ones, no `<example>` blocks).
