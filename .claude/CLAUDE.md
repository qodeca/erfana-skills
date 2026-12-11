# CLAUDE.md – erfana-skills

Maintainer-facing entry point for Claude Code (or any maintainer agent) working on this repo. End-user instructions live in `README.md`. Architectural conventions: [`docs/architecture.md`](../docs/architecture.md). Gate definitions: [`docs/verification-gates.md`](../docs/verification-gates.md) + [`docs/gates/`](../docs/gates/). Caveats: [`docs/known-caveats.md`](../docs/known-caveats.md).

## What this is

The **erfana** plugin for Claude Code – an open-source (GPL-3.0-only) orchestration toolkit, distributed via a single-plugin GitHub marketplace at `github.com/qodeca/erfana-skills`. Since v7.1.0 the same package also installs on **Qwen Code** (0.29.7+), which converts Claude Code plugins at install time – one package, no second manifest, no build step, no second release train. Everything the two hosts do differently lives in [`docs/hosts.md`](../docs/hosts.md), generated from `scripts/_lib/host_matrix.py`; read that before changing a hook matcher, a skill frontmatter key, or agent frontmatter. Maintained by Qodeca sp. z o.o. End-user docs: `README.md`. Full catalog, per-command detail, and version history: [`docs/architecture.md`](../docs/architecture.md).

Current version: **v10.6.0**. The plugin ships 22 auto-discovered skills + 41 shared agents + 6 safety hooks + 7 slash commands. Load-bearing summary below.

**Skills (22)** – all invoke as `/erfana:<name>`:

- Orchestration (6): `agent`, `issue`, `skill`, `spec`, `report`, `article` (per-skill agent notes below).
- `article` researches through `article-researcher` and reviews through the blinded `article-reviewer`; outlining, drafting, and revising run in the main conversation.
- `report` reviews through 2 plugin-root `report-*` checker agents; it ships no skill-internal agents.
- `skill` opens every operation with a coverage-map requirements interview: Create always interviews in the main conversation per `references/interview-protocol.md`; Modify/Review/Modernize gate-then-grill. Reviews run through the blinded `skill-reviewer` against `references/skill-standard.md`. Backstopped by the plugin-root `ms-grill-guard` Stop hook (sentinel `<!-- erfana:ms-grill-open -->`).
- Two skills ship runnable scripts, Node standard library only: `design` (`skills/design/scripts/` – a checker, a token builder, and an index builder; Gate 20 proves them with `tests/design/run-fixtures.mjs`) and `cut-waste` (`skills/cut-waste/scripts/` – `scan-sessions.mjs` and the per-log `scan-log.mjs`, a session-log scanner that writes counts only; Gate 21 proves it with `tests/cut-waste/`).
- Process (1): `grill-me`. Verification (1): `fact-checking` (user-invoked only). Prompting (3): `prompt`, `draft-goal`, and `raise-the-bar`. Work session (6): `autopilot`, `next-batch`, `coordinate`, `expert-panel`, `backlog` (user-invoked only – it edits and closes issues in bulk, plan first, apply on approval), and `cut-waste` (user-invoked only – it reads a project's session logs and changes that project's rules after one approval). Session closeout (2): `finish` and `handoff` (both user-invoked only). Design (1): `design`. Writing (1): `humanize` (user-invoked only – it rewrites a text or file in one of four voices and saves a file only after approval; its checks run through the plugin-root `humanize-checker` agent). Router (1): `using-erfana` (an ordinary skill, loaded when its trigger phrases match – no hook pre-loads it).
- `handoff` is adapted from `mattpocock/skills` (MIT): its upstream files stay verbatim under `skills/handoff/references/`, and `REUSE.toml` marks them MIT (the adapted `SKILL.md` carries both licenses). Keep that annotation in step when the files change.

**Safety hooks (6)** – project-agnostic safety net only (personal style preferences belong in user settings): `bash-safety`, `secret-detector`, `post-compact-reminder`, `verify-completion`, and the interview guards `grill-guard` / `ms-grill-guard` (Stop hooks that block one stop while their open-marker sentinel is present; they evaluate every stop, so the sentinel alone scopes them). All are registered in `hooks/hooks.json` and launched by `hooks/dispatch.sh`, each with a `.sh` and a `.ps1` sibling. Registration rules are under Hard constraints (Gate 14); behaviour and fixtures: [`docs/architecture.md`](../docs/architecture.md) + [`docs/gates/16-hook-fixtures.md`](../docs/gates/16-hook-fixtures.md).

**Slash commands (7)** under `commands/`, registered as `/erfana:<name>`. Per-command contracts live in each `commands/<name>.md`; the user-facing summary is in `README.md`.

Each skill lives in `skills/<name>/`: `SKILL.md` plus its own `references/` and `templates/`. No skill ships its own `agents/` folder; every agent lives in the plugin-root `agents/`. There is no shared asset bundle. One sanctioned exception: a skill may link a sibling skill's reference inside this plugin (`autopilot` -> `draft-goal/references/condition-patterns.md`, `next-batch` -> `coordinate/references/claims.md`, `skill` -> `agent/references/agent-standard.md`, `backlog` -> `issue/references/issue-guide.md` and `issue/templates/create/`, and the fan-out workflows listed at the top of `expert-panel/references/fan-out.md` -> that file). Gate 7 checks that those links resolve. Claude Code discovers a new `skills/<name>/SKILL.md` on its own, but a new skill also needs the router row, the count updates (Gate 15) and a registry regeneration (Gate 18) – follow the [new-skill checklist](../docs/architecture.md#adding-a-new-sibling-skill--checklist).

## Hard constraints (non-negotiable)

Rules below are enforced by gates (`scripts/run-all-gates.sh`); per-gate detail lives in [`docs/gates/`](../docs/gates/).

- **Zero CJK characters anywhere** in `*.md`, `*.json`, `*.html`, `*.js`, `*.mjs`, `*.jsx`, `*.py`, `*.sh`, `*.svg`, `*.yml`, `*.yaml`, `.gitignore`. UTF-8 only. (Gate 1)
- **Plugin package id is `erfana`**; the copyright holder / maintainer is `Qodeca sp. z o.o.` (`github.com/qodeca`). Legacy brand `qodesign` is forbidden across the paths Gate 11 scans – `skills/`, `.claude-plugin/`, `README.md`, `LICENSE`, `CHANGELOG.md`, `SECURITY.md`, `.github/`. One whitelisted exception: `CHANGELOG.md` (history). (Gate 11)
- **SKILL.md `name:` = folder name** for all twenty-two skills. The `/erfana:` invocation prefix derives from `plugin.json` `name: erfana`, **not** from `SKILL.md name:` (per [skills frontmatter spec](https://code.claude.com/docs/en/skills#frontmatter-reference): lowercase, hyphens, max 64 chars, no `:`). Folder-name equivalence keeps autocomplete consistent. Both namespaced (`/erfana:issue`) and bare (`/issue`) register today – tracked upstream at [anthropics/claude-code#43695](https://github.com/anthropics/claude-code/issues/43695); document the namespaced form everywhere. (Convention: Gate 2 checks only that `name:` exists, not that it equals the folder.)
- **Agent `name:` = filename basename** (no `.md`) for every `agents/*.md`. (Gate 2)
- **Agent descriptions are calm and short.** `agents/*.md` `description:` says what the agent does and when to use it in plain prose – ≤300 chars for user-facing agents, one ≤160-char `Used by <skill> to …` sentence for skill-internal ones. No "MUST BE USED", "Use PROACTIVELY", ALL-CAPS emphasis, or `<example>` blocks: Claude Code lists every agent description in every session. Guidance: `skills/agent/references/agent-standard.md`. (Convention, not gate-enforced.)
- **Skill frontmatter routes, it does not summarise the workflow.** `description:` says what the skill does, in the third person; `when_to_use:` holds the trigger phrases; the workflow goes in the body (`skills/skill/references/skill-standard.md`). Soft-warn when `description:` is over 500 chars. (Gate 2)
- **Cross-references in `skills/*/SKILL.md`, `skills/*/references/*.md`, and `agents/*.md` must resolve** from the file's directory. **A command names a plugin file only as `${CLAUDE_PLUGIN_ROOT}/<path>`**, never as a relative link: the host resolves a command's relative link from the user's project, and Gate 7 checks the plugin-root form from the repository root. No dead paths, no absolute paths to other home directories. (Gate 7)
- **Plugin manifests are valid JSON.** `plugin.json` keeps `name: erfana` + string `repository` field (not an object). `marketplace.json` plugin source starts with `./`. (Gate 3 checks only that both files parse; the field rules come from `claude plugin validate`, which CI runs with `--strict`.)
- **`hooks/hooks.json` is valid JSON**, plugin wrapper format (`{"hooks": {…}}`), every command path uses `${CLAUDE_PLUGIN_ROOT}/hooks/<script>.<ext>`. No bare absolute paths (`/Users/`, `/home/`, `/tmp/`, `/opt/`) and no `~/`. Every referenced script must exist with executable bit, a recognised shebang (`#!/usr/bin/env bash|sh` or `#!/bin/bash|sh`), and pass `bash -n`. Commands invoke `dispatch.sh <hook>` per the cross-platform contract described under "What this is" above; Gate 14 additionally verifies each dispatched `<hook>` has both siblings and PowerShell-parses the `.ps1` files when a PowerShell is on PATH (skipped on bare Linux CI). Hooks ship as the project-agnostic safety net only; personal style preferences belong in user settings. No hook definition may carry a `timeout` key: the field is seconds on Claude Code and milliseconds on Qwen Code, so no value is correct on both and the bound lives in `dispatch.sh` instead. A `PreToolUse` matcher naming a Claude-only tool name must also name its Qwen counterpart from `scripts/_lib/host_matrix.py`. Matchers are plain `|`-separated tool names, never regex: a matcher Qwen cannot resolve as an alias falls through to a substring test, so regex syntax widens coverage there without widening it here. Every stderr line preceding an `exit 2` stays a literal – Qwen parses exit-2 stderr as JSON when it parses, so interpolating a filename into a block message would let attacker-controlled text emit a JSON body and change the hook's decision. Skill-scoped hooks (SKILL.md `hooks:` frontmatter) are no longer used: Qwen ignores that field, so a guard declared there runs on one host only. (Gate 14)
- **Prose claims about plugin shape MUST match the filesystem.** Nine classes enforced atomically by Gate 15: (1) `Current version: **vX.Y.Z**` banner = `plugin.json` version; (2) per-skill internal agent counts (CLAUDE.md / README.md / docs/architecture.md / MAINTAINER.md) = `ls skills/*/agents/`; (3) "X shared agents" claims = `ls agents/*.md`; (4) top-level skills count claims = `ls skills/`; (5) hooks count claims = `ls hooks/*.sh` minus the `dispatch.sh` launcher; (6) slash command count claims = `ls commands/*.md`; (7) per-gate detail-file count claims = `ls docs/gates/*.md`; (8) every stated Qwen Code version (prose and the `verify.yml` pin) = `tested_version` in `scripts/_lib/host_matrix.py`; (9) total counts in words or digits, including the plugin manifests, = the filesystem. Checks 1–7 scan one list of docs and check 9 a wider one, both set in `scripts/gate-15-doc-claims.sh`. `MAINTAINER.md` "Current state" header is exempt from (1) only; its "Plugin scope" line participates in (2)-(6). (Gate 15)
- **Claude tool names are canonical everywhere except hook matchers.** Agent `tools:` lists stay Claude-named (Qwen's converter remaps them). Skill `allowed-tools` stays Claude-named because *Claude* is what reads it (it pre-approves tools and restricts nothing) – Qwen reads a camelCase `allowedTools` key, so erfana's hyphenated key is inert there. Hook `matcher:` strings are the one surface that must name both vocabularies. **Prose in skill and agent bodies names the action, not the tool**: `Grep(pattern="x", output_mode="files_with_matches")` becomes "search for x, listing only matching file paths", because the Claude tool names do not exist on Qwen. (Gate 14 for matchers; Gate 2 for frontmatter shape.)
- **`erfana:fact-checking` must keep `disable-model-invocation: true`.** Fact-check runs are user-requested only.
- **No deprecated Anthropic APIs in skills/agents**: no `temperature`, `top_p`, `top_k` (current Claude models reject them with a 400 – see Anthropic's parameter-deprecation table) and no fixed `thinking: {type: "enabled", budget_tokens: N}` (rejected on every current Claude model; only a subagent pinned to Haiku 4.5 still takes it) in skill body, agent body, or templates. Use `{type: "adaptive"}` + `effort` field instead. Gate 2 warns at line-start YAML-key syntax in **agent bodies only** – skill bodies and templates rely on review; blocking at review level via rule 12.7 of `skills/skill/references/skill-standard.md` (13.3/13.4 for agents, mapped in its rule index). False-positive guard skips backtick'd code references and detection regexes.
- **No reasoning-display instructions in skills/agents**: no prose telling a model to surface its internal reasoning (`show your reasoning`, `reproduce your thinking`, `thinking.display: visible`) – trips the `reasoning_extraction` refusal classifier on current Claude models (`stop_reason: "refusal"`; a fallback model does not retry it). Request evidence in structured output instead; author-filled `<critical_thinking>` blocks are exempt. Gate 2 warns; blocking at review level (rule 12.7 / 13.5). Reference: `skills/skill/references/claude-5-patterns.md`.
- **Skill descriptions follow the Claude 5 model patterns**: third-person voice (no "I can help" / "You can use" / "I'll help") – **Anthropic-required** per skill-creator/SKILL.md (rule 12.1); ≥3 specific quoted activation phrases in `when_to_use` – Anthropic requires "specific triggers" without count, **≥3 is plugin convention** for activation reliability (12.2); no filler word repetition ("comprehensive" / "thorough" / "detailed"); combined `description` + `when_to_use` ≤1,536 chars (Anthropic-documented truncation limit, 7.4). Gate 2 warns.

## Repository layout

Detailed architecture, full per-path layout, cross-skill flow, adding-new-skills procedure: [`docs/architecture.md`](../docs/architecture.md).

## Critical commands

Pre-commit + CI verification – single command for all 15 gates (all hard):

```bash
bash scripts/run-all-gates.sh
```

While you work, run only the gate for what you changed (`bash scripts/gate-NN-*.sh`, listed in [`docs/gates/`](../docs/gates/)). Run the full suite, `bash scripts/check-docs.sh`, and the generators once at the end – before committing and again after, as the pre-commit checklist asks. In the last audit (8 sessions, 2026-10-28 to 2026-11-19), the full suite ran 254 times, the doc checks 127, and the generators 108, about 4.4 hours in all; one session ran the full suite 36 times for 8 edits.

Pass condition: `=== ALL GATES PASSED ===` plus `claude plugin validate` returning `Validation passed`. Gate numbers are non-contiguous by design: retired gates leave gaps, and the survivors keep their numbers. Gate 15 (doc-claim sync) is hard – nine checks blocking releases that ship with version banner, per-skill and shared agent counts, skills count, hooks count, slash command count, or per-gate detail-file count drifted from the filesystem, a Qwen Code version that disagrees with `host_matrix.py`, or a total count in words or in the manifests.

Cross-host verification is a separate command, deliberately outside `run-all-gates.sh`:

```bash
bash scripts/qwen-smoke.sh --require
```

It installs the working tree into a throwaway Qwen profile (hermetic – it exports its own `HOME` and never touches the real `~/.qwen`) and checks the conversion. It is not a gate because it needs Qwen Code on `PATH`; without `--require` it prints `SKIP:` and exits 0, so a maintainer without Qwen is not blocked. CI passes `--require` in the `qwen-compat` job. **A green run proves the loader and the conversion, never the executor** – no erfana skill has yet run end to end inside a Qwen session. `bash scripts/qwen-live-smoke.sh` is the opt-in executor check: it starts a shipped agent on the maintainer's own provider, so it costs tokens and stays out of CI. Both Qwen scripts pin the Qwen version, because a throwaway HOME otherwise hides Qwen's self-updates and tests the older base package ([`docs/hosts.md`](../docs/hosts.md#verifying-a-host)).

The user-facing reference ([`docs/reference.md`](../docs/reference.md)) is also **generated**: after any change to a skill, agent, command, or hook, run `bash scripts/gen-reference.sh`. Gate 19 hard-fails when the page differs from what the generator produces. Documentation style and links are checked by `bash scripts/check-docs.sh` (lychee, vale, markdownlint-cli2); CI runs it with `--offline` in the `docs` job.

REUSE/SPDX licensing is **not** part of `run-all-gates.sh`: `reuse lint` runs as a separate blocking step in `.github/workflows/verify.yml` (pinned `reuse==5.1.1`). To reproduce the licensing check locally, `pip install reuse && reuse lint` (expect exit 0).

Full gate definitions: [`docs/verification-gates.md`](../docs/verification-gates.md) plus the 15 per-gate detail files under [`docs/gates/`](../docs/gates/). Architectural conventions: [`docs/architecture.md`](../docs/architecture.md).

Per-gate standalone spot-checks (frontmatter/name, manifest parse, brand consistency, hook health): [`docs/verification-gates.md`](../docs/verification-gates.md) `## Quick spot-checks`.

The skill registry ([`docs/skill-registry.md`](../docs/skill-registry.md) – every shipped skill and when it was last changed) is **generated, never hand-edited**: regenerate it with `bash scripts/gen-skill-registry.sh`. **Squash caveat:** run the regen in its own registry-only PR (nothing under `skills/`; the one exception is the same-day row in pre-commit checklist item 3) after the skill PR has squash-merged into `develop` – a regen inside a skill PR records the pre-squash subject, and Gate 18 hard-fails once that PR is squashed. Release step 3 regenerates it again, so every shipped version is accurate. Gate 18's failure and warning rules: [`docs/gates/18-skill-registry.md`](../docs/gates/18-skill-registry.md).

## Release process

The full procedure – version bump, prose markers, registry, CHANGELOG, release PR, admin merge, signed tag, GitHub Release, post-release install check, staged (rc) rollout, signed-commit verification – lives in the project skill [`.claude/skills/releasing-erfana/SKILL.md`](skills/releasing-erfana/SKILL.md). Load it before any release step. Rules that hold even without it:

- `plugin.json` `version` is the single source of truth; never add `version` to `marketplace.json`.
- The release PR (`develop` -> `main`) merges with `gh pr merge <num> --admin --merge` – **never `--squash`** (breaks the shared history of the two branches) and **never `--delete-branch`** (`develop` is long-lived). Feature PRs into `develop` take the opposite form: `--squash --delete-branch`.
- `main` rejects unsigned commits; tags are signed (`git tag -s`).
- Use the staged (rc) path for skill-frontmatter rewrites changing trigger phrases, manifest schema migrations, hook additions, or anything that could flip behavior for downstream consumers without warning.

Succession + bus-factor: [`MAINTAINER.md`](../MAINTAINER.md). Forward-looking work: [`ROADMAP.md`](../ROADMAP.md) + open GitHub issues. De-scoped items + reasoning: [`BACKLOG.md`](../BACKLOG.md).

## Things to avoid

- Hand-editing any skill's `description:` / `when_to_use:` without re-running Gate 2 – the frontmatter is the discovery surface.
- Reintroducing the v1 mega-skill pattern; each sub-skill stays single-concern, multi-skill requests route via `using-erfana`.
- Declaring a hook in SKILL.md `hooks:` frontmatter. Qwen Code's extension skill parser does not extract that field, so the hook runs on one of the two supported hosts and looks fine on the maintainer's machine. Register it in `hooks/hooks.json` instead.
- Writing Claude tool-call syntax into a skill or agent **body** (`Bash(command="...")`, `Read(file_path="...")`). Those names do not exist on Qwen, so the body instructs the model to call a tool that is not there. Name the action instead; keep real shell commands verbatim and drop only the wrapper.
- Adding or removing a skill, agent, hook, command, or MCP server without updating the counts, the verification gates, and CI. (They are discovered from `hooks/hooks.json`, `agents/`, and `commands/`; `plugin.json` declares none of them.) Gate 15 checks total counts, but not every count in every file, so follow [When a count changes](../docs/gates/15-doc-claims.md#when-a-count-changes).
- Using SSH-based marketplace add in onboarding instructions (known Windows breakage).
- Bypassing the admin-merge gate for routine releases without a one-line rationale in the PR (audit trail).
- Running the Modernize operation without appending its row to [`docs/modernization-registry.md`](../docs/modernization-registry.md) – not Gate-enforced, discipline by convention.
- Mandating "validate after every step" rituals in skill bodies – current Claude models self-verify (and over-verify when told to); validate only irreversible-side-effect steps (file writes, agent-file creation, breaking changes). **Carve-out:** this bans per-micro-step ritual, not phase-boundary outputs – a skill's declared quality gates, the `AskUserQuestion` calls that satisfy them, the turn-ending handoffs that satisfy them (a gate that prints a command for the user to run and then ends the turn, waiting on the user's result), its declared output artifacts, and its progress-tracking advance are required deliverables, not ceremony.
- Letting a skill invoke another skill or a slash command. A skill that needs one prints the command and ends the turn so the user runs it: invoking it re-enters skill-level work, and `/erfana:lens-review` in particular fans out up to ten reviewers into the caller's context. Worked example of *satisfying* this rule the other way: the ground rules of `skills/issue/SKILL.md`, whose QG-4a / QG-8 / QG-11a reviews run as embedded agent fan-outs directly in-context (no turn boundary, no user hand-off) rather than by printing a command and ending the turn.
- Authoring soft-quantifier prose (`~30-50 words`, `approximately`, `aim for`) in shipped command/skill bodies without a hard ceiling or measurable invariant – pair every soft target with a hard ceiling.

## Repository workflow

- Two long-lived branches: **`main`** (default branch – what the marketplace serves; protected by the `main-protection` ruleset: signed commits, code-owner review, and passing `verify.yml` status checks) and **`develop`** (integration branch; CI-gated via `verify.yml`, no branch protection). `verify.yml` runs on push and PR to both branches. Feature work goes on `feature/...` branches cut from `develop` and PR'd back into `develop`; a release promotes `develop` into `main` via PR, then tags `main`. Conventional Commits: `feat(...)`, `fix(...)`, `docs(...)`, `chore(...)`. Remote: `github.com/qodeca/erfana-skills`.

### Pre-commit checklist

1. **Checks pass locally** – `bash scripts/run-all-gates.sh`, `claude plugin validate .`, and `bash scripts/check-docs.sh --offline` (needs lychee, vale, and markdownlint-cli2) all report success. Run them again after committing: Gate 18 and `scripts/gen-skill-registry.sh` read git history, so a tree that passes before the commit can fail after it.
2. **Feature branch in use** – `git branch --show-current` is neither `main` nor `develop`. Skill, agent and infra changes go through `feature/...` cut from `develop` and merge into `develop` via PR; `main` receives only release PRs (`develop` -> `main`) and emergency fixes.
3. **Registry regenerated separately** – if the change touches anything under `skills/`, do NOT regenerate `docs/skill-registry.md` in the same PR (see the squash caveat under Critical commands). One exception: when a skill this PR changes already has today's date in its registry row, Gate 18 hard-fails the PR until you regenerate inside it. If that PR is then squash-merged the same day, open a registry-only PR into `develop` afterwards ([same-day rows](../docs/gates/18-skill-registry.md#limitations)).
4. **Short subjects on skill changes** – keep the commit subject at 72 characters or fewer and the PR title at 65 or fewer, because the squash subject is the title plus a space and `(#NNN)`. The registry cuts a longer subject mid-word, and the docs spelling check then fails.

### Atomic commits

Each commit's diff stays within one of `{skill-content, agent-content, infrastructure}`. A commit touching both a skill body and the gate scripts that validate it should be split – infrastructure changes affect every skill, skill content does not.

Two rulings that come up:

- **A hook-registration move is one commit, not two.** Moving a hook out of SKILL.md frontmatter into `hooks/hooks.json` changes a skill body and the hook bundle together, and Gate 15 compares the hook count against prose – so splitting it leaves the branch red either way round. Strip the frontmatter in a skill-content commit first, then move the scripts, register them and update every count string in one infrastructure commit.
- **`commands/` is infrastructure.** A slash command is plugin wiring, not skill content, even though its body reads like prose.

## Known caveats

Accepted risks and their rationale live in [`docs/known-caveats.md`](../docs/known-caveats.md) – the single running record, including every staged-rollout override. Read it before a release; do not restate or tally its entries here.
