# Supported hosts

erfana ships as a Claude Code plugin. It also runs on Qwen Code, which converts
Claude Code plugins at install time rather than requiring a package of its own.

This page is the single source of truth for how the two hosts differ. Other
documents link here instead of restating any of it. The table below is
generated from [`scripts/_lib/host_matrix.py`](../scripts/_lib/host_matrix.py)
by [`scripts/gen-hosts-table.sh`](../scripts/gen-hosts-table.sh); everything
around it is written by hand.

<!-- BEGIN generated host table -->
<!-- GENERATED - DO NOT EDIT BY HAND. Regenerate with: bash scripts/gen-hosts-table.sh -->

| Host | Key | How it consumes erfana | Install | Version tested | Hook `timeout` |
|---|---|---|---|---|---|
| Claude Code | `claude-code` | native plugin | `/plugin marketplace add qodeca/erfana-skills`, then `/plugin install erfana@erfana-skills` | – | seconds, default 600 |
| Qwen Code | `qwen-code` | converted at install time | `qwen extensions install qodeca/erfana-skills:erfana` | 0.29.7 | milliseconds, default 60000 |

Derived from `scripts/_lib/host_matrix.py`. The Qwen row was read from bundle
`chunk-SBZFGYYS.js` at version 0.29.7
(sha256 `e18ad7f7bc007fda…`); `scripts/qwen-smoke.sh` re-reads that
chunk from the installed Qwen and reports when the digest moves.
<!-- END generated host table -->

## One package, two hosts

There is no second package, no second manifest, no build step and no second
release train. Qwen Code's installer runs a manifest cascade, finds
`.claude-plugin/marketplace.json`, copies the tree into
`~/.qwen/extensions/erfana/`, rewrites each `agents/*.md` frontmatter through
its own allowlist, and writes a `qwen-extension.json` beside it. The conversion
happens on the user's machine, after the release.

**Qwen resolves the latest GitHub release tag, not a branch.** Verified from a
real install of a newer Qwen release than the tested one: `qwen extensions list`
reports a header line
`✓ erfana (10.10.0)`, then `Source: https://github.com/qodeca/erfana-skills
(Type: github-release)` and `Release tag: v10.10.0`. Two consequences for maintainers. A fix reaches Qwen
users when it is **released**, not when it merges to `main` – so a correction
worth shipping needs a release, not just a merge. And the tree a Qwen user runs
is the tagged tree, while `scripts/qwen-smoke.sh` installs the working tree by
default (CI uses that default). After a release, run
`bash scripts/qwen-smoke.sh --from-marketplace` to install and check the
published tag instead. Users update with
`qwen extensions update erfana`.

**The release has no asset, so Qwen downloads GitHub's source archive of the
tag.** That archive leaves out every path that `.gitattributes` marks
`export-ignore`: `tests/` and the other development-only files. Keep it that way.
Qwen opens every file of the extension while it starts, and v10.10.0, which
shipped `tests/` (11,356 files), made Qwen Code hang at "Initializing…".
`scripts/qwen-smoke.sh` fails when the payload is over 1,000 files.

It also runs a variable-replacement pass over **every** `.md` in the tree, not
only agent frontmatter: `${CLAUDE_PLUGIN_ROOT}` becomes the extension path,
`` ```! `` fences become `!{...}`, and `~/.claude/` becomes `~/.qwen/`. Diffing
the converted tree against the repo will surface those rewrites; they are
expected, not corruption.

Do **not** add a `qwen-extension.json` to the repository root. Qwen checks for a
native manifest first, and finding one would make it skip the Claude-plugin
conversion entirely – the repository would install worse, not better.

## What the host matrix owns

`scripts/_lib/host_matrix.py` holds the machine-readable half of this page: the
host rows, the tool alias tables, the agent-frontmatter allowlist, and a
checksum of the Qwen bundle chunk the tables were read from. Gates 2, 14 and 15
read that module, so a claim on this page and a rule in a gate cannot drift
apart. `scripts/qwen-smoke.sh` re-reads the bundle from the installed Qwen and
reports when the checksum moves.

## Tool-name vocabulary

Claude Code tool names are canonical everywhere in this repository. Qwen names
appear in two places: hook `matcher:` strings in `hooks/hooks.json`, and the
hook scripts that branch on the `tool_name` in the payload, because the payload
carries Qwen's own name. `hooks/secret-detector.sh` and its `.ps1` sibling, for
example, match both `Write|write_file` and `Edit|edit`.

| Where a tool is named | Converted by Qwen? | Rule |
|---|---|---|
| Agent `tools:` frontmatter | Yes | Write Claude names. The converter remaps them (`Bash` to `Shell`, `Read` to `ReadFile`, `Write` to `WriteFile`, `TodoWrite` to `TodoList`). Writing Qwen names here would break Claude Code. |
| Skill `allowed-tools:` | Read, but under a different key | Write Claude names, because Claude Code reads them. There they pre-approve tools and restrict nothing. See the degradation list below. |
| Hook `matcher:` | **No** | Name both hosts' tools. Gate 14 enforces this. |
| Prose inside skill and agent bodies | No | Name the action, not the tool. |

Qwen resolves a matcher alternative against `{canonical name, display name,
display name + "Tool"}` plus legacy migration names. That means several Claude
names already work there unchanged – `Edit`, `Grep`, `Glob`, `Task`,
`TodoWrite`, `AskUserQuestion`, `WebSearch`, `WebFetch`, `NotebookEdit`,
`Skill`, `ExitPlanMode`. Four do not: `Bash`, `Read`, `Write` and `MultiEdit`.
The first three have Qwen counterparts a matcher must also name; `MultiEdit` and
`SlashCommand` have none at all, so naming them is harmless and never
fires there.

One trap worth stating explicitly: do not add a lowercase `edit` alternative to
a matcher. It fails alias matching, falls through to Qwen's regex fallback, and
`new RegExp("...|edit").test("notebook_edit")` is a substring test that returns
true – silently widening the hook to notebook edits.

## Hook execution differences

The safety hooks in `hooks/hooks.json` run on both hosts. Qwen finds the file
without any declaration in `plugin.json`, unwraps the `{"hooks": {...}}` plugin
wrapper, and substitutes `${CLAUDE_PLUGIN_ROOT}` to the extension path. Only the
braced form is substituted, and only by both hosts – `$CLAUDE_PLUGIN_ROOT`
without braces reaches the shell as a literal string.

**The `timeout` field means different things on each host, so `hooks.json`
carries none.** Claude Code reads it as seconds and defaults command hooks to
600. Qwen reads the same field as milliseconds and defaults to 60000. So `5`
means five seconds on one host and five thousandths of a second on the other,
and no single number is correct on both. The five-second bound lives in
[`hooks/dispatch.sh`](../hooks/dispatch.sh) instead, where it means the same
thing everywhere. Gate 14 fails the build if a `timeout` key comes back.

Both hosts share the same blocking contract, which is why the hook scripts
themselves need no host branch:

| Signal | Meaning on both hosts |
|---|---|
| Exit 2 plus a message on stderr | Block the tool call |
| Exit 0 plus `{"decision":"block","reason":"..."}` on stdout | Block the stop |
| Exit 0, no output | Allow |
| Killed by the watchdog | **Allow.** The watchdog sends SIGTERM, so the hook exits 143 – or 137 if it survives a one-second grace and gets SIGKILL; Qwen's own timeout produces 142. Neither is 2, so neither is read as a block |

That last row is the one to remember: the hooks fail open. A hook that cannot
run does not protect you. `hooks/dispatch.sh` prints a stderr note when it skips
a hook because `jq` or `cygpath` is missing, but it exits 0, so the host may not
show the note. A watchdog timeout is silent: the launcher hides the reap
message on purpose.

## What degrades on Qwen Code

Everything here is accepted and documented rather than fixed, because the fix
would live upstream or would cost Claude Code users something.

- **The two interview guards are ordinary Stop hooks now, not skill-scoped
  ones.** Qwen's extension skill parser does not extract `hooks:` frontmatter.
  Its own source calls that an open alignment task and only speculates that it
  may be a security boundary, so it may change. erfana therefore registers both
  guards in `hooks/hooks.json`, where both hosts see them. If Qwen later starts
  reading skill `hooks:`, the guards would register twice.
- **Skill `allowed-tools:` is inert.** Qwen's extension parser reads
  `allowedTools` in camelCase; erfana writes the hyphenated Claude spelling. The
  field is never read, so erfana's skills get no pre-approved tools there. The
  spelling stays as it is because Claude Code reads it to pre-approve tools.
- **Command `allowed-tools:` has no effect either**, so the scoped
  `Bash(...)` grants in commands become approval prompts.
- **Agent `effort:` and `capabilities:` are dropped** by the converter, along
  with `type:` and `file_restrictions:`. They stay in the files because Claude
  Code uses them.
- **The post-compaction reminder runs on `SessionStart` with the `compact` matcher**, because Qwen reads a `PostCompact` hook's output back into nothing. Qwen adds `SessionStart` output to the context with `<` and `>` escaped; the reminder uses neither.
- **`/goal` is Qwen's own command, not Claude Code's.** Qwen Code has a `/goal`
  with `set`, `edit`, `pause`, `resume`, and `clear`, and its turn limits are
  runtime settings rather than words in the goal
  ([goal mechanics](../skills/draft-goal/references/goal-mechanics.md)).
  `erfana:autopilot` and `erfana:draft-goal` write goals for Claude Code's
  evaluator; whether such a goal drives an autopilot run on Qwen is not
  verified. The state file and owner queue do not depend on `/goal`.
  On Qwen, `erfana:vibe` asks once whether to drive its end run (the unattended
  steps after `/erfana:vibe end`) with Qwen's `/goal`, and recommends its
  fallback mode, which runs those steps in the same turn without a goal.
- **Skill names can clash with Qwen's bundled skills.** A newer Qwen release than the
  tested one ships a bundled `coordinate` skill. The prefix keeps the two apart:
  `/erfana:coordinate` starts erfana's. Read from Qwen's code, the `erfana.<name>`
  rename below applies to extension commands only, not to skills.
- **Commands register unnamespaced** – `/doc-update`, not `/erfana:doc-update` –
  so a name collision with a Qwen builtin renames the extension command to `erfana.<name>` rather than dropping it - the builtin takes the bare name, but the erfana command stays reachable under the dotted form.
- **Skills start by their prefixed name** – `/erfana:issue`, not `/issue`. Tested
  on 2026-12-13 in headless runs on 0.29.7 and 0.29.10: every erfana skill loaded
  by its prefixed name, and none by its bare name. The commands were the other way
  round. A skill in the user's own folder has no prefix and starts by its bare name
  (`qwen-live-smoke.sh` P7). The test proves that the skill text reaches the model,
  not that the skill then runs to its end. To repeat it, see
  [Verifying a host](#verifying-a-host).
- **`erfana:prove-it` starts only when the user types it.** On Qwen Code too, a model
  cannot load it, so a request in plain words does not start it. With the prefix it
  runs to its end (see [What is not verified](#what-is-not-verified)), and its Stop guard blocked one ending
  without a report on 0.29.7 (2026-12-13).
- **`$ARGUMENTS` is not substituted.** Qwen uses `{{args}}` and otherwise
  appends the raw invocation to the end of the prompt. Since v10.6.0 erfana's
  commands carry no placeholder at all: Claude Code then appends the arguments
  as an `ARGUMENTS:` line and Qwen appends the invocation, so each command reads
  its arguments from the end of the prompt on both hosts. P6 checks this on
  0.29.7 with a user-scope test command; the extension path is assumed to match.
- **A subagent cannot show an approval prompt.** On Qwen Code a background
  subagent cannot show one, and web fetch asks for approval by default
  (0.29.7), so a reviewer's web request waits for an approval the user never
  sees. erfana's fan-outs therefore do the web research in the main session
  unless web calls are pre-approved (`yolo` mode), and the reviewers do not
  search ([`fan-out.md`](../skills/expert-panel/references/fan-out.md)).
- **`erfana:cut-waste` has nothing to read.** It scans Claude Code's session logs under `~/.claude/projects/`; Qwen Code keeps its sessions elsewhere in another format, so the scanner finds no logs and the skill stops and says so.
- **Skill activation may be less reliable.** A field report on Claude-authored
  skills under Qwen found the host worse at deciding to load a skill at all, and
  the workaround that helped was a `UserPromptSubmit` hook re-injecting the
  trigger rules. That is a user-side settings change, not something this
  repository ships.

## Verifying a host

| Check | Command |
|---|---|
| Cross-host wiring rules | `bash scripts/run-all-gates.sh` (Gates 2, 14, 15) |
| Hook behaviour on real payloads | `bash scripts/gate-16-hook-fixtures.sh` |
| Install and conversion on Qwen | `bash scripts/qwen-smoke.sh` |
| The published release on Qwen | `bash scripts/qwen-smoke.sh --from-marketplace` |
| Agents and commands in a live Qwen session (opt-in, uses your provider) | `bash scripts/qwen-live-smoke.sh` |
| The generated table above | `bash scripts/gen-hosts-table.sh` produces no diff |

The smoke test is deliberately not part of `run-all-gates.sh`. That runner has
to stay executable with only bash and Python, and the smoke test needs a Node
CLI installed. It skips cleanly when `qwen` is not on the path; CI runs it with
`--require`, which turns the skip into a failure.

Qwen Code updates itself into `~/.qwen/updates/npm` and runs that copy; the
npm package is only the base. Both Qwen scripts run in a throwaway HOME, which
hides that folder, so they pin the run through the launcher's
`QWEN_CODE_MANAGED_NPM_PIN` setting (`scripts/_lib/qwen_pin.py`). By default
they run the tested version when it is installed, else the version you use;
set `ERFANA_QWEN_VERSION` to pick another installed version. Without the pin a
run silently tests the base package – 0.26.4 on the maintainer's machine.

`scripts/qwen-live-smoke.sh` copies your Qwen `settings.json` and `.env` into
the throwaway HOME and deletes them on exit. It starts a shipped agent on your
provider, checks that agents answer to the bare name and not to
`erfana:<name>`, and checks that a command and a skill receive their arguments. It costs
model tokens, so CI does not run it.

No script tests the name of every skill. To do it by hand on a new Qwen version,
use the setup of `qwen-live-smoke.sh`: the version pin, a throwaway HOME with your
`settings.json` and `.env`, and the installed working tree. Confirm the version with
`qwen --version`, then run `qwen -o text "/erfana:<name> say OK"` once per name, each
with a fresh copy of that HOME. The skill loaded when a line of its text is in
`<throwaway HOME>/.qwen/projects/*/chats/*.jsonl`. The model's answer alone proves
nothing, and a timeout counts as unknown. Delete the HOME afterwards, because it
holds your provider key.

## What is not verified

The gates and the smoke test prove the loader and the wiring. They do not prove
the executor. One erfana skill has been run end to end inside a Qwen session:
`erfana:prove-it`, report only, on one sample job – once on 0.29.7 and twice on
0.29.10 ([records](../tests/prove-it/README.md)). No other skill has.

Resolved in v10.5.0: agents pinned `model: opus` / `sonnet`, which Qwen sends
to the provider verbatim; a non-Claude provider rejected it with a 400. Agents
now carry no `model` line, and Gate 2 fails on one (evidence in
[`known-caveats.md`](known-caveats.md)).

Since v10.6.0, reviewers of untrusted text come from read-only pools declared
in the command or skill that starts them (an `erfana:read-only-pool` comment).
Gate 2 checks each pool agent by what its tools can do – read, web, write,
shell – in Claude and Qwen names alike, through the capability map in
`scripts/_lib/host_matrix.py`. Qwen renames `Bash` to `Shell` and `Write` to
`WriteFile` on install, so a check on literal tool names passed agents that
could run commands. Agents are started by the name the host lists:
`erfana:<name>` on Claude Code, `<name>` on Qwen Code.

Accepted risks are recorded in [`known-caveats.md`](known-caveats.md).

## Choosing models for agents

Every erfana agent runs on the session model. To choose differently:

| Want | Claude Code | Qwen Code |
|---|---|---|
| One model for every agent | Set `CLAUDE_CODE_SUBAGENT_MODEL`; add `CLAUDE_CODE_SUBAGENT_MODEL_FORCE=1` to override every source | Use that model for the session |
| A different model for one agent | Not available: a copy in `.claude/agents/` becomes a separate agent (`code-reviewer`), while erfana skills keep calling `erfana:code-reviewer` | Copy it into `.qwen/agents/` or `~/.qwen/agents/` with a `model` your provider serves; a project or user agent with the same name replaces the extension's |
| A cheaper model for light agents | Not available | Set `fastModel` and copy the agent with `model: fast` |

A copy does not update with the plugin; check it after each erfana release.

## Adding a third host

1. Add a row to `HOSTS` in `scripts/_lib/host_matrix.py`, and its tool aliases
   to `TOOL_ALIASES` if they differ.
2. Run `bash scripts/gen-hosts-table.sh` and commit the regenerated table.
3. Extend `CLAUDE_TO_QWEN_TOOL` – or generalise it – so Gate 14's matcher rule
   covers the new vocabulary.
4. Add a smoke test alongside `scripts/qwen-smoke.sh` and a CI job that runs it,
   plus a weekly canary against that host's latest release.
5. Write the degradation list here before claiming support anywhere else.

Support is revocable. `MAINTAINER.md` carries the demotion rule: a host whose
canary is red across two consecutive releases drops back to documented
best-effort.
