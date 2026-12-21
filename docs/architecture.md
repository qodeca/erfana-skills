# Architecture – orchestration plugin layout

How the erfana plugin is organized internally, and the conventions a maintainer must follow when adding or modifying skills and agents. This document holds the repository layout (the [layout tree](#repository-layout) below) as well as the reasons behind it; `CLAUDE.md` only points here.

## One domain, one plugin (v7.0+)

The plugin shipped as a focused design toolkit through v3.2.0. v4.0.0 widened it into a design + orchestration toolkit by absorbing a pool of shared agents and 6 orchestrator skills from the maintainer's previously-global `~/.claude/` configuration. **v7.0.0 removed the design half entirely** – the six `design-*` skills, the `design-shared` asset bundle, the brand-system layer, and the six gates that guarded them. What remained was a single-domain orchestration toolkit; a new `design` skill, built on different rules, returned after v9.3.1: six orchestration skills plus single-skill branches (process – `grill-me`; verification – `fact-checking`; prompting – `prompt`, `raise-the-bar`, `draft-goal`; work session – `autopilot`, `next-batch`, `coordinate`, `expert-panel`, `backlog`, `cut-waste`; design – `design`; writing – `humanize`; session closeout – `finish`, `handoff`) behind one bootstrap router, and 43 shared agents today. How the agent pool grew and shrank release by release is in [`../CHANGELOG.md`](../CHANGELOG.md).

Every skill is self-contained. There is no shared asset bundle and no brand data: skills produce code, prose, and repository artifacts for whatever project they run against.

### One package, two hosts

erfana ships as a Claude Code plugin and also runs on Qwen Code, which converts Claude Code plugins at install time. That conversion is the whole integration: **no second package, no second manifest, no build step, no second release train.** Qwen's installer reads `.claude-plugin/marketplace.json`, copies the same tree onto the user's machine, and rewrites what it needs to – after the release, from the same tag Claude Code users install. A `qwen-extension.json` must never be added to the repository root: finding a native manifest makes Qwen skip the plugin conversion entirely, so the repository would install worse, not better.

Everything host-specific lives in [`hosts.md`](hosts.md) – the tool-name vocabulary, the hook `timeout` mismatch, the list of what degrades on Qwen, and how to verify a host. That page is the single source of truth and this document deliberately does not restate it. Its machine-readable half is `scripts/_lib/host_matrix.py`, which Gates 2, 14 and 15 read directly, so a claim on that page and a rule in a gate cannot drift apart.

## Skill decomposition

Every skill follows the superpowers `writing-skills` rule "one skill, one well-defined behavior". Multi-skill requests route through the bootstrap rather than through a mega-skill; the v1 mega-skill pattern is a documented anti-pattern in `CLAUDE.md`.

### Orchestration skills (6, v4.0+)

| Sub-skill | Single concern |
|---|---|
| `erfana:agent` | Claude Code agent lifecycle – Create, Review, Modify, and Pairs (doer/reviewer agents) – written as a brief. Interviews, design, writing, and edits run in the main conversation against `references/agent-standard.md`; `agent-researcher` gathers sourced best practices and the blinded `agent-reviewer` judges readiness. |
| `erfana:article` | Medium-form article authoring (research → outline → draft → review → revise → publish or archive, plus status and listing), bilingual Polish/English. Researches through `article-researcher` and reviews through the blinded `article-reviewer`; outlining, drafting, and revising run in the main conversation. |
| `erfana:issue` | One GitHub issue at a time (create / multi-phase implement / review code / display read-only `show issue` / `list issues` / `search issues`). The Implement operation is **autonomous** – it designs, builds, reviews, and fixes without blocking on intermediate approvals, resolving architecture/technical decisions by best practice plus judgment – and commits nothing before the user accepts the result at UAT; the brief rebuild retired the run-state comment and resume. It runs 13 phases with 13 phase gates plus 3 embedded review sub-gates (QG-4a design review, QG-4b judgment, QG-11a change-set review); the design (QG-4a) and the change set (QG-8, QG-11a) are reviewed by reviewer agents the operation fans out itself – no user-run `/erfana:lens-review` – with CRITICAL/HIGH findings fixed inline and MEDIUM/LOW routed to a judge. The user is asked at five points only: a genuine requirements ambiguity in the requirements phase (phase 2), UAT acceptance (QG-11), the commit and branch-action confirmation (QG-12), a reviewer contradiction that cannot be resolved, and a gate that still fails after three attempts; a headless run stops before creating a branch, and a CI run is refused at QG-0. |
| `erfana:report` | Consulting reports with Pyramid Principle, SCQA, Five Cs. Written as a brief (ground rules, house standard, one section per operation); reviews measure the report with `scripts/text-metrics.mjs` (Gate 23) and run six checks through the shared `report-language-checker` and `report-structure-checker` agents, which judge context from those numbers. |
| `erfana:skill` | Claude Code skill lifecycle – Create, Review, Modify, and the **Modernize operation**, which reviews an existing skill with the blinded `skill-reviewer` against `references/skill-standard.md`, lets the user pick the changes, and applies them in the main conversation with backups and a focused re-review. Every operation opens with a **coverage-map requirements interview** run in the main conversation per `references/interview-protocol.md`: Create always interviews; Modify/Review/Modernize gate-then-grill, backstopped by the `ms-grill-guard` Stop hook (registered in plugin-root `hooks/hooks.json` since v7.1.0; scoped to a live interview by its open-marker sentinel, not by its registration). Audit-trail per skill: [`modernization-registry.md`](modernization-registry.md). |
| `erfana:spec` | 4-tier specification management (T1 issue → T4 standard) – Create, Change, Review, Reconcile, Archive and list – written as a brief. Requirements, creation, edits, and reconciliation run in the main conversation; `spec-app-researcher` researches similar applications, the blinded `spec-validator` reviews, and `spec-compliance-checker` compares a spec with the code. |

### Process skills (1, v4.2.3+)

| Sub-skill | Single concern |
|---|---|
| `erfana:grill-me` | Interview the user one question at a time until a 16-dimension coverage map is closed – every area done, or skipped with a stated reason. Originally imported from upstream `superpowers:grill-me` (v4.2.3); rewritten in v6.2.0 into a machine-checkable protocol: per-message coverage-map line, laddered follow-ups, decisions ledger, mandatory late rounds (since v9.0.0: reversibility, non-obvious edge cases, and the expert gap; the premortem was removed), prediction-test exit gate, rationalization table from observed baseline excuses, and a `grill-guard` Stop hook (registered in plugin-root `hooks/hooks.json` since v7.1.0, scripts under `hooks/` and fixtures under `tests/hooks/grill-guard/`, Gate 16; it evaluates every stop and the open-marker sentinel alone scopes it to a live interview). v6.6.0 makes the interview proportional: three depths (`short` / `standard` / `full`) the model selects from blast radius, reversibility, cost of being wrong, and consumers (any one-way door, external consumer, or money / legal / safety / data-loss exposure forces `full`; ambiguity resolves upward); skips batched into one mandatory sizing statement instead of one `AskUserQuestion` per waiver; the seven mandatory dimensions compressed rather than dropped at `short`; and a depth-relative question floor (5 / 10 / 16). The exit gate holds at every depth. Ships `references/question-stems.md`, which records per dimension what survives a short pass. Brand-agnostic. |

### Verification skills (2, v4.2.7+)

| Sub-skill | Single concern |
|---|---|
| `erfana:fact-checking` | Validate markdown analysis documents against source materials by extracting atomic factual claims, tracing each to its source passage, classifying findings by severity (Critical / Error / Warning / Info), and applying user-approved corrections. Written as a brief: source discovery, claim extraction, the interactive review, and approved fixes run in the main conversation; one blinded verifier, `fact-checking-verifier`, returns a verdict with quoted evidence per claim. Manual-only via `/erfana:fact-checking <target-file>` (`disable-model-invocation: true`); it is discovered like any skill, but Claude cannot start it on its own. Up to about 50 claims go to one verifier; larger documents are split into batches of about 25 claims verified in parallel, reconciled by claim id, with missing or failed batches sent again. All ingested document/source text is treated as untrusted data, and fix application anchors on verbatim text. Migrated from a prior Qodeca consulting project, Modernize-passed in v4.2.7, and lens-review-hardened in v4.6.0. Brand-agnostic. |
| `erfana:prove-it` | Check finished work – code, a document, or a plan – against the original request: rebuild the requirements before opening the work, match each to fresh evidence and each change back to a requirement, fix only confirmed gaps, and end with a proof table (open rows first, no totals). Two depths: light, and full, which adds sourced expert rules, named plan faults, breaking a scratch copy, and one separate `solution-reviewer` that never sees the author's claims (`references/full-depth.md`). The `prove-it-guard` Stop hook blocks one stop without a filled table. Measured against planted gaps in `tests/prove-it/`. `disable-model-invocation: true`. |

### Prompting skills (3)

| Sub-skill | Single concern |
|---|---|
| `erfana:prompt` | Interview the user one decision at a time and write or improve a prompt for Claude Opus 5.5, Sonnet 5.5, or Fable 5.2. SKILL.md holds the question protocol and the Claude 5 wording principles; `references/` holds the interview ledger and branches, the composable templates, and model guidance with the official URLs and a review date to recheck against. Authors prompts only – never executes the task a prompt describes. |
| `erfana:raise-the-bar` | Rewrite a request the user is about to give Claude into a more ambitious one through three lenses – altitude (the outcome behind the task), depth (how a top practitioner would do it), range (other fields, as work rather than role-play) – keeping only raises the workspace supports and an outside judge can check, then print it for the user to run. `references/lenses.md` holds the lenses and the grounding test. Adapted from Felix Rieseberg's "How to be more ambitious: a tutorial for humans with models"; wording is new. Never does the work itself. |
| `erfana:draft-goal` | Turn an intention into a `/goal` completion condition the goal evaluator can judge from the transcript (one outcome, numbered checks with visible evidence, exclusions, owner-decisions clause, turn bound) and print it for the user to paste between fixed START and END marker lines, at or under about 3,500 characters (Claude Code refuses a `/goal` over 4,000) – never runs `/goal` itself. `references/` holds the goal mechanics (checked against the Claude Code docs, with Qwen Code differences) and weak-to-strong condition patterns. Step structure adapted from Qwen Code's bundled `goal-draft` skill (Apache-2.0); wording is new, so it carries the repository's default GPL-3.0-only licence with a credit paragraph in SKILL.md. |

### Work-session skills (7)

| Sub-skill | Single concern |
|---|---|
| `erfana:autopilot` | Unattended run setup and upkeep – goal condition from the session, `.local/autopilot.md` state file (progress, owner queue, decisions), resume after restart; the `post-compact-reminder` hook points to the state file while it says `Status: active`. Prints the `/goal` line between START and END marker lines; never runs it. When a `/goal` is already running, it writes no new one and sets the run up against it, keeping its run rules in a Run rules section of the state file. |
| `erfana:next-batch` | Rank free open issues by delivery impact, group the top N by theme, save `.local/next-batch.md`. Read-only on GitHub. |
| `erfana:coordinate` | Claims on GitHub (`claimed` label + `<!-- erfana:claim -->` comment) so parallel sessions and clones do not collide; board, release, and sibling-session status exchange. The claim rules (`references/claims.md`) are shared with `next-batch` and `autopilot`. |
| `erfana:expert-panel` | Fan out read-only top-practitioner reviewers over a plan, design, or documents; merge; have `finding-verifier` rule on every finding; ask the owner's decisions; write an improved version to a new file. Adds a failure-analyst role for plans with an irreversible or high-stakes step. |
| `erfana:backlog` | Keep the open-issue list true: `merge` folds duplicates and groups small issues, `refine` checks every open issue against the merged code. Plan first under `.local/backlog/`, apply only the lines the user left ticked, one paced write at a time; every close is confirmed by `finding-verifier`. `disable-model-invocation: true`. |
| `erfana:cut-waste` | Measure where one project's Claude Code sessions wasted tokens and time, from counts only – `scripts/scan-sessions.mjs` and `scripts/scan-log.mjs` (Node 18+, standard library only) never write log content – rank it, and turn the top items into at most five project rules, scripts, or hooks after one approval. Each run saves its numbers under `.local/cut-waste/`, so the next run shows which change cut waste and proposes removing the rest. Proved by [Gate 21](gates/21-cut-waste.md). `disable-model-invocation: true`. |
| `erfana:vibe` | Vibe coding session: `start` sets up a branch, the vibe file under `.local/vibe/<branch>/`, and the running app; while vibing it builds requests the fast way and logs every shortcut; `end` asks the decisions it can foresee, prints a `/goal` line, then unattended finds and fixes every quick and dirty part (shortcut log plus the `vibe-gap-finder` fresh review), runs built-in checkers for at most five rounds, compares approved screens before and after, and stops at one pull request with green checks. Never merges. `disable-model-invocation: true`. |

### Design skills (1)

| Sub-skill | Single concern |
|---|---|
| `erfana:design` | Design systems and HTML and CSS designs for desktop, web, and mobile, through seven operations (Create system, Change system, Audit system, New design, Revise, Migrate, Set status). Review pages run no JavaScript and hide nothing, so every comment stays visible. Ships a checker, a token builder, and an index builder in `skills/design/scripts/`, proved by [Gate 20](gates/20-design-checker.md), and the Cascadia Mono files its documentation pages use; `ux-designer`, `ui-designer`, `ux-reviewer`, and `ui-reviewer` do the design and review work. |

### Writing skills (1)

| Sub-skill | Single concern |
|---|---|
| `erfana:humanize` | Rewrite one AI-sounding or hard-to-read text or file as good human writing for a named reader, in a chosen voice (business formal, consulting, technical, personal, explanatory), in English or Polish. Diagnoses both machine-sounding patterns and faults that make the text hard for that reader, and shows the diagnosis; works a text of more than 4,000 words in parts, each approved on its own. Builds a keep list of facts before the rewrite, asks the author for missing details through the question tool instead of inventing them, has the blinded `humanize-checker` agent compare the rewrite with the original, shows the full new text, and saves a file only after approval. Makes no claim about AI detectors. `disable-model-invocation: true`. |

### Session closeout skills (2)

| Sub-skill | Single concern |
|---|---|
| `erfana:finish` | Git closeout – commit, push, pull request, optional merge after the checks pass, and cleanup of merged branches and worktrees – stopping where the project's own rules forbid a step. `disable-model-invocation: true` because it pushes. |
| `erfana:handoff` | Write a portable handoff document to the OS temp directory for another agent or person. `disable-model-invocation: true`. Adapted from `mattpocock/skills` (MIT); upstream files are kept verbatim under `references/` and licensed MIT in `REUSE.toml`, provenance in `references/UPSTREAM.md`. |

### Bootstrap (1)

`erfana:using-erfana` – the router. Claude loads it like any other skill when a request matches its triggers; nothing loads it automatically. It holds one flat "Which skill" table that maps what the user wants straight to one of the 22 other skills. For the seven skills only the user can start (`prove-it`, `fact-checking`, `humanize`, `backlog`, `cut-waste`, `finish`, `handoff`) the row says "Suggest" and names the slash command instead of routing.

Each skill's frontmatter follows the shape in `skills/skill/references/skill-standard.md` section 3: `description:` says what the skill does, in the third person (Gate 2 soft-warns over 500 characters), and `when_to_use:` carries the triggers ("Use when the user says …", with at least three quoted phrases). Only `grill-me` still opens its description with "Use when". Adding a new skill repeats the pattern.

## Repository layout

```text
erfana-skills/
├── .claude-plugin/
│   ├── plugin.json          ← name=erfana, version=X.Y.Z (live: see CLAUDE.md banner)
│   └── marketplace.json     ← marketplace catalog
├── .github/workflows/verify.yml ← CI: gates, docs (links, style, Markdown), qwen-compat, powershell, secret-scan jobs
├── .vale.ini                ← Vale style config; rules in .vale/styles/Erfana (dashes, headings, plain words), vocabulary in .vale/styles/config/vocabularies/Erfana
├── .markdownlint-cli2.jsonc ← Markdown structure rules
├── lychee.toml              ← link-checker config (local links and #fragments block; the docs CI job reports web links without blocking)
├── agents/                  ← 43 shared agents; flat directory; Claude Code auto-discovers (history in CHANGELOG.md)
├── skills/
│   ├── agent/     ← orchestration skill; references/ (agent standard, pairs), templates/
│   ├── article/   ← references/, templates/ (research and review through 2 plugin-root article-* agents)
│   ├── issue/     ← references/ (one file per operation + embedded review + code-review standards), templates/create/, templates/implement/
│   ├── report/              ← brief-style SKILL.md (was managing-reports); references/, templates/, examples/, scripts/ (text metrics, Gate 23)
│   ├── skill/     ← references/ (skill standard, interview protocol, Claude 5 patterns), templates/; its ms-grill-guard lives in plugin-root hooks/ since v7.1.0
│   ├── spec/      ← references/ (tiers, registry, writing requirements, review checks, downstream links), templates/ (T1-T4, schemas)
│   ├── grill-me/            ← process skill (v4.2.3+); references/ only – its grill-guard lives in plugin-root hooks/ since v7.1.0
│   ├── fact-checking/       ← verification skill (v4.2.7+); references/ only
│   ├── prove-it/            ← verification skill (user-invoked only); references/ (full depth, AI faults), scripts/ (log checker, Gate 22); its prove-it-guard lives in plugin-root hooks/
│   ├── prompt/              ← prompting skill; references/ (interview, templates, model guidance)
│   ├── draft-goal/          ← prompting skill; references/ (goal mechanics, condition patterns)
│   ├── raise-the-bar/       ← prompting skill; references/ (the three ambition lenses)
│   ├── autopilot/           ← work-session skill; SKILL.md only (uses draft-goal's condition patterns)
│   ├── next-batch/          ← work-session skill; SKILL.md only (uses coordinate's claim rules)
│   ├── coordinate/          ← work-session skill; references/claims.md (shared with next-batch and autopilot)
│   ├── expert-panel/        ← work-session skill; SKILL.md only
│   ├── backlog/             ← work-session skill (user-invoked only); references/ (bulk rules, plan and apply); uses issue's guide and templates
│   ├── cut-waste/           ← work-session skill (user-invoked only); references/, templates/, scripts/ (session-log scanner, Gate 21)
│   ├── design/              ← design skill; references/, templates/, scripts/ (checker, token builder, index builder, Gate 20)
│   ├── humanize/            ← writing skill (user-invoked only); references/ (patterns, reader faults, voices, Polish rules, dated word lists)
│   ├── finish/              ← session-closeout skill (user-invoked only)
│   ├── handoff/             ← session-closeout skill (user-invoked only); references/ holds MIT upstream files
│   └── using-erfana/        ← bootstrap meta-router
├── hooks/                   ← eight safety hooks (.sh + .ps1 siblings) + dispatch.sh launcher + hooks.json wiring (v4.1+; cross-platform v4.2.20+; interview guards promoted to plugin root v7.1.0+)
├── commands/                ← slash commands (v4.1+: doc-update; v4.2.5+: project-status; v4.2.6+: session-status; v4.2.11+: lens-review; v4.2.14+: explain-issue; session-watch; cleanup)
├── changelog.d/             ← one changelog fragment per PR; folded into CHANGELOG.md at release
├── scripts/
│   ├── run-all-gates.sh     ← runs every gate; gates 1-11 run inline, gates 14-23 call the scripts below
│   ├── gate-14-hooks.sh, gate-15-doc-claims.sh, gate-16-hook-fixtures.sh, gate-17-publication-readiness.sh, gate-18-skill-registry.sh, gate-19-reference.sh, gate-20-design-checker.sh, gate-21-cut-waste.sh, gate-22-prove-it-log.sh, gate-23-report-text-metrics.sh
│   ├── gen-skill-registry.sh, gen-reference.sh, gen-hosts-table.sh ← generators for docs/skill-registry.md, docs/reference.md, docs/hosts.md
│   ├── check-docs.sh        ← lychee + vale + markdownlint-cli2 + the tutorial's Step 2 block in one command (--offline skips web links)
│   ├── qwen-smoke.sh        ← cross-host install check and the payload file-count limit (outside the gates)
│   └── _lib/                ← host_matrix.py (host vocabulary), gate2_detector.py
├── tests/                   ← dev-only: export-ignore in .gitattributes keeps it and the other dev-only paths out of the Qwen release archive (docs/hosts.md)
│   ├── hooks/               ← fixtures replayed by Gate 16: bash-safety, secret-detector (Claude Code and Qwen Code payloads), verify-completion, grill-guard, ms-grill-guard, prove-it-guard, plus _fixtures (slow hooks for the timeout test)
│   ├── cut-waste/           ← scanner test (builds made-up session logs at run time), run by Gate 21
│   ├── prove-it-log/        ← log-checker test (builds made-up Claude Code and Qwen Code logs at run time), run by Gate 22
│   ├── report-text-metrics/ ← text-metrics test (a made-up report with known counts), run by Gate 23
│   ├── prove-it/            ← sample jobs with planted gaps, answer keys, runner, and scorer; outcome/ measures the delivered work; paid runs, outside the gates
│   ├── design/              ← checker fixtures run by Gate 20
│   ├── gate-02-fixtures/, gate-02-model-fixtures/, gate-02-top-bar-fixtures/ ← valid and invalid frontmatter replayed by Gate 2
│   └── <skill>/cases.md     ← golden cases per skill (agent, article, autopilot, backlog, coordinate, expert-panel, fact-checking, issue, next-batch, report, skill, spec)
└── docs/
    ├── README.md            ← docs home: the four user doc types, then the maintainer pages
    ├── tutorial.md          ← your first erfana session, install to first finished task
    ├── how-to.md            ← goal-oriented recipes (install, update, specs, issues, unattended runs, troubleshooting)
    ├── explanation.md       ← how erfana is built and why; glossary
    ├── reference.md         ← generated by gen-reference.sh: every skill, agent, command, and hook (Gate 19)
    ├── hosts.md             ← Claude Code and Qwen Code differences; its host table is generated by gen-hosts-table.sh
    ├── architecture.md      ← this document
    ├── verification-gates.md← index for the 17 gates
    ├── known-caveats.md     ← accepted risks, one section per release that added any
    ├── modernization-registry.md ← audit-trail of Modernize passes per skill
    ├── skill-registry.md    ← generated: every skill + when it last changed (Gate 18)
    ├── publish-runbook.md   ← executed 2026-06-13; only the main-protection ruleset recipe remains
    ├── oss-launch-checklist.md ← remaining post-publication and data-protection obligations
    ├── release-notes-v6.0.0.md ← historical snapshot of the OSS release
    ├── assets/social-preview/ ← README logo (light, dark), the GitHub preview image, and its source card.html
    └── gates/               ← 17 per-gate detail files; numbering is historical and non-contiguous (gates 5, 6, 8, 9, 12, 13 retired with the old design skills in v7.0.0)
```

### Cross-cutting safety surface (v4.1+)

The plugin's hook bundle (`hooks/`) is the project-agnostic safety net that travels with the plugin install:

| Hook | Event | What it catches |
|---|---|---|
| `bash-safety.sh` | PreToolUse / `Bash\|run_shell_command` | Destructive shell patterns informed by 2025-2026 incident research – `rm -rf` self-deletion, force-push to protected branches, IMDS metadata exfiltration, `tar --absolute-names`, persistence backdoors, fork bombs, cloud teardown commands. Since v9.1.0 each `rm` target is judged on its own (paths at least two levels below home or in a temp folder pass, including `$VAR/…` when the variable was set to such a path in the same command), a download piped into `python3 -c`, `python3 -m json.tool`, or `jq` passes, and quoted heredoc bodies fed to `cat`, `tee`, or an interpreter are not scanned. |
| `secret-detector.sh` | PreToolUse / `Write\|Edit\|MultiEdit\|write_file` | About 20 secret and token patterns from the gitleaks v8.28+ canonical config (AWS, OpenAI, Anthropic, GitHub, GitLab, Hugging Face, Sentry, Postman, Slack, npm, Stripe, Google, Azure, database URIs, JWTs, PEM keys). Skips any file whose basename contains `test`, `spec`, `fixture`, `mock`, `example`, or `sample` (a substring match, case-insensitive) or ends in `.md`, and any script under a `hooks/` folder. Known defect (inferred, untested on GNU grep): the Anthropic pattern uses `\d` inside `grep -E`, which GNU grep does not support, so that one pattern may miss on Linux. |
| `finish-line-guard.sh` | PreToolUse / `Write\|Edit\|MultiEdit\|NotebookEdit\|write_file`, and shell commands handed over by `bash-safety` | Phase 2 of the finish-line lock. Acts only while `.local/<skill>.lock` exists at the project root; refuses file-tool writes to the paths it lists (by resolved path, symlinks and `..` followed, letter case ignored, and hard links recognised) and common shell writes to them – redirects, `tee`, `sed -i`/`perl -i`, `cp`, `mv`, `install`, `ln`, `rsync`, `dd of=`, `truncate`, `rm`, `git checkout/restore/rm/mv/stash`. The lock file may be deleted (the release) but not edited. Writes from inside a program (`python -c`, a script), `patch`, `git apply`, and archive extraction are not seen; the recipe's final fingerprint check covers them. |
| `post-compact-reminder.sh` | SessionStart (`compact`) | Re-injects load-bearing facts after context compaction + current git state snapshot; while an untracked `.local/autopilot.md` starts with `Status: active`, adds its path and one fixed line to re-read its Authorized by the owner and Run rules sections (never its content). SessionStart, because PostCompact output reaches the model on neither host. |
| `verify-completion.sh` | Stop | A success-claim regex triggers it; the session log decides. A session with no file edit passes. After the last file edit some tool or shell result must follow (reads, searches, and bookkeeping tools do not count); otherwise it blocks one stop, tagged `[erfana:verify-completion]` so the next stop passes. When the log cannot be read it falls back to the older evidence-phrase regex. v4.2.9+ adds (a) a sentinel-comment allowlist – the literal `<!-- erfana:status-template -->` emitted by `/erfana:project-status` and `/erfana:session-status` bypasses the success-claim check, enforced for symmetry by Gate 16; (b) an unclosed-fence fallback that uses the unstripped body when the message has an odd number of code fences; (c) a `\bverified\b` word-boundary fix so "unverified" no longer satisfies the verification check. v4.2.14+ extends the allowlist to a second sentinel `<!-- erfana:explain-template -->` emitted by `/erfana:explain-issue` (reserved for future `explain-*` siblings); Gate 16 enforces symmetry for the new sentinel across `commands/explain-issue.md` and the hook in addition to the existing status family. |
| `grill-guard.sh` | Stop | Blocks one stop attempt per turn while a `grill-me` interview is still open – the trailing `<!-- erfana:grill-open -->` marker is present. Fence- and inline-code-aware, so a message merely quoting the marker does not re-trigger it. Backstop only; the protocol lives in the skill (v6.2.0+, promoted to plugin root v7.1.0). |
| `ms-grill-guard.sh` | Stop | The same one-stop block for a `skill` requirements interview, keyed on `<!-- erfana:ms-grill-open -->` (v6.4.0+, promoted to plugin root v7.1.0). |
| `prove-it-guard.sh` | Stop | Blocks one stop while `prove-it` is active and the last message has no report marker (`<!-- erfana:prove-it-report -->`) with a filled-in proof table. A bare "verified" counts as an empty cell, because `verify-completion` accepts that word. The skill is active when the host's own skill-load record is in the session log (`transcript_path`, sent by both hosts) and no report or earlier block follows it; with no such record, or no readable log, the hook is silent. It also passes while a background agent runs. It checks that the table is filled, not that it is true. |

**Cross-platform implementation (v4.2.20+).** Each of the eight hooks ships in two forms: the `.sh` shown above (macOS/Linux) and a faithful `.ps1` port (Windows). `hooks.json` never names a `.sh`/`.ps1` directly – every command runs `bash "${CLAUDE_PLUGIN_ROOT}/hooks/dispatch.sh" <hook>`, and `dispatch.sh` picks the sibling: the PowerShell one through `powershell.exe` on Windows (OS detected by `uname`; the script path is handed over in `cygpath -m` forward-slash form to dodge bash-to-native quoting) or the bash one elsewhere. It does not `exec` the hook. It buffers the payload to a temp file and runs the hook in the background under a watchdog with a 5-second bound; `ERFANA_HOOK_TIMEOUT` overrides the bound and is clamped to 1–60 seconds. On macOS and Linux the watchdog kills the hook's whole process group; under Git Bash on Windows it kills only the hook process. A hook killed this way exits 143, which neither host reads as a block. Before a bash hook other than `post-compact-reminder` runs, the launcher checks for `jq` and, when it is missing, prints a note and skips the hook (fail open). Exit codes and stdout still pass through, so exit 2 still blocks and stdout JSON is still honoured. This exists because Git Bash on Windows ships without `jq`, so the bash hooks parsed empty input and silently no-op'd there. The PowerShell ports use built-in `ConvertFrom-Json` (no `jq`), `-cmatch`/`-match` to mirror `grep -E`/`grep -iE` case sensitivity, and `(?m)` to preserve per-line `^`/`$` anchoring. A Windows host without Git Bash is uncovered (PowerShell can't launch `bash dispatch.sh`) – the same gap the prior `.sh`-only bundle had; see [`known-caveats.md`](known-caveats.md).

**Cross-host registration (v7.1.0+).** `hooks/hooks.json` is the only place a hook is declared. Both supported hosts read that file, so anything registered there runs on both; a hook declared in a skill's `hooks:` frontmatter runs on Claude Code alone, because Qwen Code's skill parser does not extract that field at all. That is why the two interview guards moved out of `skills/grill-me/` and `skills/skill/` into the plugin root in v7.1.0 – a skill-scoped guard was dead on one of the two hosts. As ordinary Stop hooks they now evaluate **every** stop, and the open-marker sentinel in the message – not the registration – is what scopes each one to a live interview. Two further wiring rules follow from the same split: `hooks.json` carries no `timeout` key, and every matcher names both hosts' tool vocabulary. Gate 14 enforces both; the reasoning behind them is in [`hosts.md`](hosts.md), and [`known-caveats.md`](known-caveats.md) records what stays unverified.

The bundle is project-agnostic by design – no hook reads a `SKILL.md`. Two hooks know about a skill: `post-compact-reminder` checks only whether the first line of the autopilot state file `.local/autopilot.md` says `Status: active`, and the interview guards key on their skills' open-marker sentinels. Personal style preferences (worktree ban, en-dash policing, English-only, per-account budgets) live in user settings, not the plugin. Validated by Gate 14 (`scripts/gate-14-hooks.sh`), which now also asserts both siblings exist per dispatched hook and PowerShell-parses the `.ps1` files when a PowerShell interpreter is on PATH.

Slash commands (`commands/`) follow the same auto-discovery pattern as skills: drop a `.md` file with optional YAML frontmatter, Claude Code registers it as `/erfana:<name>`. Currently ships seven: `cleanup` (finds leftovers in files, git, and GitHub, then acts on each group only after approval), `session-watch` (a 30-minute timer that keeps the task list current; it changes only the task list), `doc-update` (v4.1+; v4.2.16+ safety/coverage/currency rewrite – live-change-set detection, full documentation-surface discovery, no git action by default; v5.1.0+ status/changelog eviction into home docs, whole-file necessity prune with `CHANGELOG`/ADR/`README` exempt, and `AskUserQuestion`-confirmed section/file removals; session and recent-work review, automatic additions for future agent sessions, and a three-specialist review pass), `project-status` (v4.2.5+; v4.2.8+ stakeholder rewrite; v4.2.9+ sentinel + dual-issue probe + DIP fix; v4.2.10+ hard length rule + mandatory Layer 2), `session-status` (v4.2.6+; v4.2.8+ stakeholder rewrite; v4.2.9+ sentinel + DIP fix; v4.2.10+ hard length rule + mandatory Layer 2), `lens-review` (v4.2.11+; v4.2.12+ PM-facing output redesign), and `explain-issue` (v4.2.14+). The two status commands and `explain-issue` share the same stakeholder register and hallucination guards but split on output shape and namespace:

- **Status family (`*-status`).** Both ship the same protocol shape: PO/PM/BA audience explicitly named, three outcome-shaped axes (**what we worked on / what we accomplished / where we landed**), two-layer recommended-next (stakeholder milestone sentence + italicised `Suggested first step:` hint for Claude), word budget ~175-220 / hard cap 280, and a hard hallucination-guards section (source attribution, no acronym expansion without evidence, no evaluative adverbs without evidence, quantifier grounding, status-label criteria, date discipline, grounded issue/PR translations, banned narrative phrases, an **abstract** inventory-negation rule that names no hook implementation in command prose per v4.2.9 DIP fix, confidence-calibration headline when state is partial). v4.2.10+ elevates two soft rules to hard ones: every support bullet has a hard 55-word ceiling – `project-status` also requires the three bullets to fall within ±15 words of each other, while `session-status` only asks that they stay of similar length – and Layer 2 is always emitted (the prior "skip when caught up" carve-out is removed; a new priority rung 5 in both commands covers post-release / smoke / MAINTAINER-checklist follow-ups so the caught-up rung becomes the genuine empty case, not the slip-prone default). Both templates end with a mandatory invisible `<!-- erfana:status-template -->` sentinel that `verify-completion.sh` keys on; Gate 16 enforces symmetry across the two status command files and the hook. `project-status` additionally fetches `gh issue view` / `gh pr view` for any issue or PR mentioned with a plain-language description so the translation is grounded, and (v4.2.9+) issues two `gh issue list` calls – one filtered to your assigned issues, one with no assignee filter – so the report covers both the personal todo and the full open-issue queue; `session-status` sources from in-context conversation with a light git probe.
- **Explain family (`explain-*`, v4.2.14+).** `explain-issue` takes one GitHub issue reference (bare number, `#N`, or full URL) and emits a single Pyramid-Principle brief pitched at the same PO/PM/BA audience. Deep input feeds translation (issue payload with its comments, linked PRs, files and spec IDs referenced in the body, commits matching `#N`) but the rendered brief stays one PM/PO section with no engineering appendix – an explicit divergence from the dual-layer `lens-review` output. Classification chain (labels → Conventional-Commits title prefix → body heuristic → default `question`) adapts the three support axis labels per type; the family ships **without** a `Suggested next step` line because the stakeholder owns the action queue. Length is adaptive: at most 40% of the issue body word count, floor 120 words, hard cap 400; per-bullet ceiling 55 words with ±15-word balance (inherited from the v4.2.10 status-command lesson). Coverage is hybrid (silent on full data, `_Data note: …_` footer on material gaps, `Issue #N – state unclear, partial signals available` headline on ground-loss). Output ends with `<!-- erfana:explain-template -->`; Gate 16 enforces symmetry for the new sentinel across `commands/explain-issue.md` and the hook, reserving the literal for future `explain-*` siblings (a likely `explain-pr` mirrors the same shape). The namespace is hyphen-tagged – the `*-status` and `explain-*` suffixes group cleanly in autocomplete and stay open for additional siblings.

### Shared resources

- **`agents/` at plugin root** – 43 shared agents; flat directory of `*.md` files. Auto-discovered by Claude Code; skills and commands delegate to them through the subagent tool. They fall into two groups:
  - *Skill-owned* (16) – the name starts with the owning skill's name: `spec-` (3), `issue-` (2), `skill-` (1), `agent-` (2), `article-` (2), `fact-checking-` (1), `report-` (2), `backlog-` (1), `humanize-` (1), `vibe-` (1).
  - *Shared or standalone* (27) – the `e2e-` agents (4), the `release-` agents (2), and generic names (21, including `solution-*`, UI/UX and `ux-writer`, `finding-verifier`, and the general reviewers and developers). Most are called by `issue`, `spec`, `expert-panel`, or `lens-review`; four – `documentation-writer`, `release-preparer`, `release-quality-runner`, and `ux-writer` – are not referenced by any skill or command and run only when a user or Claude picks them directly.

   The generic-name agents (`code-reviewer`, `commit-writer`, `software-developer`, etc.) carry collision risk with built-ins or other plugins (last-loaded wins) – see `SECURITY.md > Known limitations`.
- **No shared content bundle.** Since v7.0.0 every skill owns its own references and templates; there is no hoisted bundle. Nine skills and two commands link straight into a sibling's folder, and renaming or moving the target file breaks them (Gate 7 catches the broken link):
  - `next-batch` and `autopilot` use the claim rules in `skills/coordinate/references/claims.md`.
  - `autopilot` and `vibe` write their goal condition by `skills/draft-goal/references/condition-patterns.md`, and `issue` locks its finish line by the recipe in the same file.
  - `skill` points agent authors to `skills/agent/references/agent-standard.md`.
  - `backlog` writes issue bodies by `skills/issue/references/issue-guide.md` and the templates in `skills/issue/templates/create/`.
  - `skill`, `agent`, and `raise-the-bar` size attempts by the checker classes in `skills/prove-it/references/checker-classes.md`.
  - The fan-out workflows listed at the top of `skills/expert-panel/references/fan-out.md` (that file keeps the one list) run their agent fan-outs by it. Gate 7 also scans `commands/`, because two of them are commands.

### Per-skill nested agents

No skill ships internal agents under `<skill>/agents/` any more: the published Claude Code plugin spec documents only plugin-root `agents/`, so every agent lives there. `article` hoisted its agents to `article-*` in v4.3.0, and `report` (then `managing-reports`) replaced its 11 nested agents with two plugin-root `report-*` checkers when it was rebuilt as a brief. No skill defines a nested `agents/` folder.

### Convention: subagents cannot call `AskUserQuestion`

`AskUserQuestion` is **not delivered to subagents spawned via the `Task`/Agent tool**, even when listed in the agent's `tools:` frontmatter (background subagents auto-deny the prompting call; foreground ones never receive it). An agent that calls it directly silently fails to gather input. The required pattern across every skill in this plugin:

- The **agent returns a structured set of proposed questions** (AskUserQuestion-shaped: `header`, `question`, `options`, one `recommended`, `multiSelect`) plus what it already extracted. It never calls `AskUserQuestion`.
- The **orchestrator** (the skill running in the main conversation) asks those questions via `AskUserQuestion`, batching at most 4 per call, then passes the answers back to the agent or carries them forward.
- A **skipped answer is valid** – record it and proceed; never loop re-asking the same question.

Canonical shape: the agent returns its question with the context and options the user needs, and the main conversation asks it and passes the answer back. The brief-style skills (`agent`, `skill`, `report`, `issue`) go further and keep questions in the main conversation altogether: their agents never need the user mid-task.

### Where new content goes – the rule

- **Reference prose** (how-to depth a skill body cannot carry) → `skills/<name>/references/foo.md`.
- **Templates** → `skills/<name>/templates/`.
- **Agent prompts** → plugin-root `agents/<prefix-name>.md`; a skill-owned agent starts with its skill's name. No skill ships its own `agents/` folder.
- **Gate logic** → `scripts/`, with a matching detail file under `docs/gates/`.

Nothing is hoisted into a shared bundle; the only cross-skill links are those listed under [Shared resources](#shared-resources). Gate 7 walks every cited path from each file's perspective and fails on broken links.

### File-size convention

When a skill file approaches the 500-line cap, hoist the single most cohesive section to a sibling file under `references/` rather than refactoring the whole file, and have the sibling cite its parent. Apply it at 480+ lines rather than waiting for the cap. The older split patterns – the per-operation `reference/*-phase-requirements.md` files and the `issue` `phases/` / `operations/` / `examples/` splits – went away when the skills were rebuilt as briefs; the history is in [`../CHANGELOG.md`](../CHANGELOG.md).

## Cross-skill flow

The bootstrap (`skills/using-erfana/SKILL.md`) routes to the orchestration skills and to single-skill branches: a process branch (`grill-me`, v4.2.3+), a prompting branch (`prompt`, `draft-goal`, `raise-the-bar`), and a work-session branch (`autopilot`, `next-batch`, `coordinate`, `expert-panel`). It does not route to the eight user-invoked skills – `prove-it`, `fact-checking`, `humanize`, `backlog`, `cut-waste`, `vibe`, `finish`, and `handoff` – it only suggests their slash command. Orchestration skills are independent of each other; the process branch is a leaf that may hand off to an orchestration skill when the user is ready to execute the locked plan.

### Orchestration flow

```text
User intent → using-erfana (router, one flat table)
                  │
                  ├─ orchestration
                  │    ├─ agent lifecycle? → agent
                  │    ├─ article (research → publish)? → article
                  │    ├─ GitHub issue (create / implement / review)? → issue
                  │    ├─ consulting report? → report
                  │    ├─ skill lifecycle? → skill
                  │    └─ specification (T1-T4)? → spec
                  ├─ process: stress-test a plan? → grill-me
                  ├─ prompting: prompt / ambition / goal? → prompt, raise-the-bar, draft-goal
                  ├─ work session
                  │    ├─ unattended run or resume? → autopilot
                  │    ├─ next issues to work on? → next-batch
                  │    ├─ claims and parallel sessions? → coordinate
                  │    └─ specialist review of a plan? → expert-panel
                  └─ user-invoked only (suggest the command, never route)
                       ├─ prove finished work → /erfana:prove-it
                       ├─ fact-check a document → /erfana:fact-checking <file>
                       ├─ rewrite AI-sounding text → /erfana:humanize
                       ├─ merge duplicates, check open issues → /erfana:backlog
                       ├─ commit, push, pull request → /erfana:finish
                       └─ hand the work over → /erfana:handoff
```

Orchestration skills are **independent** – they pick by domain, not by lifecycle stage of a shared deliverable. Each owns its own workflow and delegates to agents in the plugin-root `agents/` via the `Task` tool.

### Cross-skill composition

If a single conversation spans two skills (e.g. a spec and the issues that implement it), invoke them sequentially – the skill that locks the source material first, then the skill that consumes it. No skill invokes another; a skill that needs one prints the command and ends the turn.

## Adding a new sibling skill – checklist

1. **Pick the folder name**. Lowercase kebab-case, a short name for the domain (e.g. `skills/feedback/`). The folder name becomes the namespace suffix (`erfana:feedback`).
2. **Create `skills/<name>/SKILL.md`** with frontmatter:
   - `name: <name>` (must match folder name; Gate 2 enforces).
   - `description:` what the skill does, in the third person, in one or two sentences (≤500 chars; Gate 2 warns above threshold). Follow `skills/skill/templates/skill-template.md`.
   - `when_to_use:` the triggers, starting "Use when the user says …" (specific triggers per Anthropic; ≥3 quoted activation phrases is the plugin-convention Gate 2 v4.2.0+ heuristic for activation reliability, refined v4.2.1).
   - `allowed-tools:` minimal set.
   - Combined `description` + `when_to_use` ≤1,536 chars (Anthropic-documented truncation limit, Gate 2 v4.2.0+).
   - `disable-model-invocation: true` ONLY if the skill is user-invoked-only (currently `prove-it`, `fact-checking`, `humanize`, `backlog`, `cut-waste`, `vibe`, `finish`, and `handoff`).
   - `effort:` (v4.2.0+, optional but recommended for orchestrator skills): per section 7 of `skills/agent/references/agent-standard.md`. No `model:` pin – omit it or write `inherit` (a pin fails on Qwen Code with a non-Claude provider).
3. **Body structure**: write the body as a brief – ground rules first, then one outcome-led section per operation – per section 4 of `skills/skill/references/skill-standard.md` ("The body: write a brief").
4. **References**: skill-internal docs go under `skills/<name>/references/` and `skills/<name>/templates/` (plus `examples/` where a skill needs worked examples). Prefer citing nothing outside the skill's own folder except plugin-root `agents/`; if the skill must use a sibling's reference file, link it relatively and add it to the cross-skill list under [Shared resources](#shared-resources).
5. **Add agents (optional)**:
   - Plugin-root agents → `agents/<prefix-name>.md` (use a unique team prefix to avoid generic-name collisions; see `SECURITY.md > Known limitations`).
   - A skill-owned agent starts with its skill's name (`spec-validator`, `skill-reviewer`). No skill ships a nested `agents/` folder.
   - Leave out `model:` (Gate 2 fails on any `model` line in an agent, `inherit` included) and choose `effort:` per section 7 of `skills/agent/references/agent-standard.md`; omitting `effort` is valid and the agent then follows the session. Routine validators at `low` effort are far cheaper than reviewers at `high`; the savings compound across long workflows.
   - **Never** declare `temperature`, `top_p`, `top_k` (400 error on Claude Opus 4.7 and later per Anthropic's parameter-deprecation table) or fixed `thinking: {budget_tokens: N}` on Claude 5 models (Haiku 4.5 exempt) in agent code (Gate 2 + Section 13.3/13.4 BLOCKING).
6. **Update `skills/using-erfana/SKILL.md`** – add a row to its "Which skill" table. For a `disable-model-invocation` skill the row says "Suggest `/erfana:<name>`", and the command also goes in the ground-rules list of user-invoked commands. Add a trigger phrase to its `when_to_use` if useful.
7. **Update `README.md`** – add a row to the appropriate skills sub-table at the top.
8. **Add a changelog fragment** in `changelog.d/` ([format](../changelog.d/README.md)); do not edit `CHANGELOG.md`.
9. **Do not bump `version`** – the version bump belongs to the release procedure in [`.claude/skills/releasing-erfana/SKILL.md`](../.claude/skills/releasing-erfana/SKILL.md).
10. **Run `bash scripts/run-all-gates.sh`** – Gate 2 lists the new skill (and any added agents) and enforces frontmatter invariants; Gate 7 hard-fails on broken citations; Gate 15 hard-fails until every prose skills-count claim matches the filesystem; Gate 19 hard-fails until you run `bash scripts/gen-reference.sh`.
11. **Open a PR into `develop`** – CODEOWNERS auto-tags the code owner. Squash-merge it with `gh pr merge <num> --squash --delete-branch`; the admin bypass (`--admin --merge`) is only for PRs from `develop` into `main` (releases and docs-only publishes).
12. **Regenerate the skill registry in a separate change** – once the skill PR is on `develop`, run `bash scripts/gen-skill-registry.sh` and land `docs/skill-registry.md` in a registry-only PR (nothing under `skills/`). Regenerating inside the skill PR records the pre-squash subject, and Gate 18 hard-fails the moment that PR is squashed; see the squash caveat in [`CLAUDE.md`](../.claude/CLAUDE.md).

## What this architecture deliberately does NOT include

- **MCP servers**. The plugin currently does not bundle MCP servers. If a future skill needs runtime tooling, document the MCP server in `.mcp.json` and update CI to validate it.
- **Project-level skills** (`.claude/skills/` in employee repos). The plugin is plugin-scope only. Personal/project skills override plugin skills per CC's scope precedence; that's documented in README troubleshooting, not enforced by this plugin.
- **Cross-skill invocation**. No skill invokes another. Apart from the router, the only coupling is the three reference-file links listed under [Shared resources](#shared-resources). A skill that would need a sibling's behaviour prints the sibling's command and ends the turn instead of invoking it.

Note on agents: v4.0.0 added `agents/` and per-skill nested agents; the nested agents are gone and the live count is the one stated at the top of this document. The architectural rule is that agents are an **implementation detail of orchestration skills** – they execute multi-phase work the orchestration skills break down via the `Task` tool. Adding an agent requires updating every "43 shared agents" count claim (`CLAUDE.md`, `README.md`, `docs/architecture.md`, `MAINTAINER.md`) and the agent count in the `plugin.json` description; Gate 15 enforces the prose claims.

## See also

- [`README.md`](README.md) – the docs home: user guides first, then the maintainer pages.
- [`CLAUDE.md`](../.claude/CLAUDE.md) – hard constraints and the maintainer workflow; the release process lives in [`.claude/skills/releasing-erfana/SKILL.md`](../.claude/skills/releasing-erfana/SKILL.md)
- [`hosts.md`](hosts.md) – the single source of truth for host differences: which hosts are supported, how Qwen Code converts the plugin at install time, the tool-name vocabulary rules, what degrades there, and how to verify a host.
- [`skill-registry.md`](skill-registry.md) – generated inventory of every shipped skill and the last commit that touched it; regenerate with `scripts/gen-skill-registry.sh`, policed by Gate 18.
- [`verification-gates.md`](verification-gates.md) – index for the 17 gates (all hard); per-gate detail under [`gates/`](gates/), one file per gate. Includes Gate 2 (frontmatter for skills + agents + Claude 5 model patterns incl. the reasoning-display detector with committed fixtures, v4.0+ extended v4.2.0+ and v6.3.0), Gate 7 (cross-references across skills + agents), Gate 14 (hooks valid, v4.1+), Gate 15 (doc-claim sync, v4.1.2+, extended v4.1.3+ to cover skills / hooks / slash command counts; v4.2.2 extended `docs_to_scan` to include `skills/using-erfana/SKILL.md` and `docs/verification-gates.md`), Gate 16 (verify-completion fixture replay + sentinel symmetry, v4.2.9+), Gate 17 (publication readiness, v6.0.0+), Gate 18 (skill-registry sync against git history – list drift and impossible dates hard, lagging dates warn, v6.6.1+)
- [`modernization-registry.md`](modernization-registry.md) – audit-trail of every skill that has been through the Modernize operation (v4.2.0+) – first pass, last pass, scope, score. Convention-enforced (not gated). Updated atomically with each Modernize pass.
- [`known-caveats.md`](known-caveats.md) – accepted risks from the v4.0.0 scope widening, v4.1.0 hooks migration, the 2026-05-17 v4.2.8 → v4.2.10 same-day release chain, and every later release that added one (generic-name agent collisions, skipped rc soaks, `~/.claude/` duplication, etc.). The running tally of no-staged-rollout overrides lives in that file's newest section – the last one in the file – and is not restated here. Extracted from CLAUDE.md to keep that file under the 40 KB recommended ceiling.
- [`../CHANGELOG.md`](../CHANGELOG.md) – release narrative including v4.0.0 widening + accepted-risk audit trail
- [`../ROADMAP.md`](../ROADMAP.md) – sequenced upcoming work
- [`../BACKLOG.md`](../BACKLOG.md) – items intentionally NOT on the roadmap, with reasoning
- [`MAINTAINER.md`](../MAINTAINER.md) – succession plan, signed-commits setup
- [obra/superpowers writing-skills](https://github.com/obra/superpowers/blob/main/skills/writing-skills/SKILL.md) – the canonical reference for skill-authoring conventions this plugin follows
- [code.claude.com/docs/en/skills](https://code.claude.com/docs/en/skills) – current SKILL.md frontmatter spec (April 2026)
