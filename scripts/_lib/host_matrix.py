# SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
# SPDX-License-Identifier: GPL-3.0-only
"""Host matrix - the one place that knows how erfana's two hosts differ.

erfana ships as a Claude Code plugin. Qwen Code converts Claude Code plugins at
install time (it reads .claude-plugin/marketplace.json, copies the tree into
~/.qwen/extensions/<name>/, rewrites agent frontmatter and writes its own
qwen-extension.json), so one package serves both hosts with no build step.

Three surfaces are NOT converted and therefore have to be written for both
hosts by hand. This module is what the gates, the generator and the smoke test
all read so those three surfaces cannot drift apart:

1. hook `matcher:` strings in hooks/hooks.json - matched against the host's own
   tool vocabulary, never remapped (TOOL_ALIASES, CLAUDE_TO_QWEN_TOOL);
2. the hook `timeout` field - seconds on Claude Code, milliseconds on Qwen, with
   different defaults, so no value is correct on both (HOSTS);
3. agent frontmatter - Qwen's converter re-serialises from a fixed allowlist and
   silently drops everything else (AGENT_FRONTMATTER_KEPT / _DROPPED).

Deliberately plain dicts, not JSON plus a schema plus a loader. The payload is
about fifteen facts for two hosts; a config layer would be more machinery than
data. Gate 4 already ast.parses everything under scripts/_lib, so this file is
syntax-checked without a self-test of its own.

Consumers:
  scripts/gen-hosts-table.sh   - generates the host table inside docs/hosts.md
  scripts/gate-14-hooks.sh     - matcher dual-naming and the timeout ban
  scripts/gate-02 (inline)     - agent name rules, frontmatter key allowlist,
                                 the read-only reviewer pools (capabilities)
  scripts/qwen-smoke.sh        - version drift, the bundle checksum below, and
                                 the converted agents' capabilities

Every value here was read out of the installed Qwen bundle, not out of
documentation. Provenance for each block is recorded inline. When Qwen ships a
new version the bundle checksum stops matching and the smoke test says so -
that is the only thing standing between this file and silent rot.
"""

# --- Hosts -----------------------------------------------------------------
#
# `hook_timeout_unit` and `hook_timeout_default` are the reason hooks/hooks.json
# carries no `timeout` key at all. Claude Code reads the field as seconds and
# defaults command hooks to 600 (Claude Code hooks guide, "Limitations":
# "`command`, `http`, `mcp_tool`: 10 minutes"). Qwen reads the same field as
# milliseconds and defaults to 60000 (hookRunner.ts:
# `const timeout = hookConfig.timeout ?? DEFAULT_HOOK_TIMEOUT` with
# `DEFAULT_HOOK_TIMEOUT = 6e4`, used raw). So `5` means 5 s here and 5 ms there,
# and `5000` means 5 s there and 83 minutes here. The bound lives in
# hooks/dispatch.sh instead, where it means the same thing on both.

HOSTS = {
    "claude-code": {
        "display": "Claude Code",
        "consumes": "native plugin",
        # Two steps: adding the marketplace alone installs nothing.
        "install": (
            "/plugin marketplace add qodeca/erfana-skills",
            "/plugin install erfana@erfana-skills",
        ),
        "hook_timeout_unit": "seconds",
        "hook_timeout_default": 600,
        "min_version": None,      # no floor established; the plugin API is stable
        "tested_version": None,   # tracks whatever the maintainer runs
    },
    "qwen-code": {
        "display": "Qwen Code",
        "consumes": "converted at install time",
        "install": ("qwen extensions install qodeca/erfana-skills:erfana",),
        "hook_timeout_unit": "milliseconds",
        "hook_timeout_default": 60000,
        # 0.22.3 was read first; 0.29.7 was re-read and exercised live on
        # 2026-12-10 (agents started against a DeepSeek provider). The floor is
        # set equal to the tested version deliberately: claiming support for a
        # release we never opened would be a guess, and Qwen is pre-1.0 with a
        # two-day release cadence.
        "min_version": "0.29.7",
        "tested_version": "0.29.7",
    },
}

# --- Bundle provenance -----------------------------------------------------
#
# esbuild content-hashes the chunk filenames, so the NAME changes on every Qwen
# release even when the tables inside do not. Locate the chunk by content (the
# file matching the regex `ToolNames\s*=\s*\{` - 0.22.3 printed it with
# spaces, 0.29.7 minifies it to `ToolNames={`), then compare its digest. A mismatch means
# the alias tables below may have moved and must be re-read - it is not by
# itself a failure of erfana, which is why the smoke test reports it rather than
# the gates.

QWEN_BUNDLE = {
    "locate_by": r"ToolNames\s*=\s*\{",
    "observed_file": "chunk-SBZFGYYS.js",
    "observed_sha256": "e18ad7f7bc007fda3a8048406fccaac31e88e803cdcec79a022f10bdfc1d059d",
    "observed_version": "0.29.7",
}

# --- Tool vocabulary -------------------------------------------------------
#
# Qwen builds a hook matcher's target set as
#   {canonical, displayName, displayName + "Tool"} + legacy migration names
# (tool-utils.ts, TOOL_ALIAS_MAP). `matchesToolName` splits an unanchored `|`
# matcher into alternatives and exact-matches each against that set, falling
# back to `new RegExp(matcher).test(canonicalName)`.
#
# Only the tools erfana actually names in a matcher, an allowed-tools list, or an
# agent `tools:` line are listed. Read from TOOL_NAME_ALIASES in 0.29.7, which
# now also accepts the Claude names `Bash`, `Write`, and `Read` directly; the
# partner rule below is kept so matchers stay explicit. The PreToolUse payload carries the CANONICAL name, which is why
# hooks/secret-detector.sh has to accept `write_file` and `edit` in its body
# even where the matcher already fires.

TOOL_ALIASES = {
    "run_shell_command": ["run_shell_command", "Shell", "ShellTool", "Bash"],
    "write_file": ["write_file", "WriteFile", "WriteFileTool", "Write"],
    "read_file": ["read_file", "ReadFile", "ReadFileTool", "Read"],
    "edit": ["edit", "Edit", "EditTool", "replace"],
    "grep_search": ["grep_search", "Grep", "GrepTool", "search_file_content", "SearchFiles"],
    "glob": ["glob", "Glob", "GlobTool", "FindFiles"],
    "agent": ["agent", "Agent", "AgentTool", "task", "Task", "TaskTool"],
    "todo_write": ["todo_write", "TodoList", "TodoListTool", "TodoWrite", "TodoWriteTool"],
    "ask_user_question": ["ask_user_question", "AskUserQuestion", "AskUserQuestionTool"],
    "web_search": ["web_search", "WebSearch", "WebSearchTool"],
    "web_fetch": ["web_fetch", "WebFetch", "WebFetchTool"],
    "notebook_edit": ["notebook_edit", "NotebookEdit", "NotebookEditTool"],
    "skill": ["skill", "Skill", "SkillTool"],
    "exit_plan_mode": ["exit_plan_mode", "ExitPlanMode", "ExitPlanModeTool"],
    "list_directory": ["list_directory", "ListFiles", "ListFilesTool", "ReadFolder"],
    # Code mode (0.29.x): one tool that reaches other tools from generated code.
    # No erfana agent lists it; it is here so the capability map below treats
    # it as able to change files and run commands.
    "exec": ["exec", "Exec", "ExecTool"],
}

# Claude tool name -> the Qwen canonical name a matcher must ALSO carry, or None
# when the Claude name already appears in the Qwen alias set (or has no Qwen
# counterpart at all). Gate 14 reads this: a matcher naming a key on the left
# must also name its value on the right.
#
# `Edit` is the case worth spelling out. It looks like it needs a partner and
# does not: `Edit` is Qwen's DISPLAY name for canonical `edit`, so a matcher
# saying `Edit` already fires on every Qwen edit. Adding a lowercase `edit`
# alternative would be actively harmful - it fails alias matching, then hits the
# regex fallback, where `new RegExp("...|edit").test("notebook_edit")` is a
# substring test that returns true and silently widens coverage.

CLAUDE_TO_QWEN_TOOL = {
    "Bash": "run_shell_command",
    "Write": "write_file",
    "Read": "read_file",
    "Edit": None,          # display-name alias of `edit`; already resolves
    "Grep": None,          # display-name alias of `grep_search`
    "Glob": None,          # display-name alias of `glob`
    "Task": None,          # legacy display name of `agent`
    "TodoWrite": None,     # legacy display name of `todo_write`
    "AskUserQuestion": None,
    "WebSearch": None,
    "WebFetch": None,
    "NotebookEdit": None,
    "Skill": None,
    "ExitPlanMode": None,
    "MultiEdit": None,     # no Qwen counterpart exists; nothing to name
    "SlashCommand": None,  # no Qwen counterpart exists
}

# Claude-only names with no Qwen tool behind them. Naming one in a matcher is
# not an error - it simply never fires on Qwen. Gate 14 does NOT report these
# separately: they map to None in CLAUDE_TO_QWEN_TOOL, which is structurally
# indistinguishable from Edit's "already resolves as a display-name alias", so
# matcher_partners() returns nothing for either. The list documents the
# distinction for a reader; it does not drive a check.
NO_QWEN_COUNTERPART = ["MultiEdit", "SlashCommand"]

# --- Hook events -----------------------------------------------------------
#
# Where a hook's plain stdout goes, per event, for the events erfana registers.
# `post-compact-reminder` runs on SessionStart with the `compact` matcher
# because that is the one post-compaction channel the model sees on both hosts:
#   - Claude Code adds SessionStart stdout to the context and fires it with
#     source `compact` after a compaction; PostCompact output goes to the debug
#     log only (Claude Code hooks reference).
#   - Qwen 0.29.7 calls fireSessionStartHook("compact") after a compaction,
#     matches the matcher against the source (matcherKind "sessionTrigger"),
#     and turns plain stdout into additionalContext for the events in
#     PLAIN_TEXT_CONTEXT_EVENTS (SessionStart, UserPromptSubmit,
#     UserPromptExpansion, PreCompact), escaping < and > on the way.
#     PostCompact output is not read back into the conversation.
# A SessionStart matcher names sources, not tools; Gate 14 checks it against
# SESSION_START_SOURCES instead of the tool vocabulary.

HOOK_STDOUT_REACHES_MODEL = {
    "SessionStart": {"claude-code": True, "qwen-code": True},
    "PostCompact": {"claude-code": False, "qwen-code": False},
}

SESSION_START_SOURCES = {"startup", "resume", "clear", "compact"}

# --- Agent frontmatter -----------------------------------------------------
#
# convertClaudeAgentConfig re-serialises each agents/*.md from this allowlist and
# writes the result back into the installed copy. Anything absent is dropped
# without a warning. `tools:` values are remapped on the way through
# (CLAUDE_TOOLS_MAPPING: Bash->Shell, Read->ReadFile, Write->WriteFile,
# TodoWrite->TodoList, LS->ListFiles, Task->Task; BashOutput and KillShell are
# dropped; unmapped names pass through unchanged), which
# is why agent tools: lists keep Claude names and hook matchers do not.

AGENT_FRONTMATTER_KEPT = [
    "name", "description", "color", "tools", "model",
    # Kept by VALUE but renamed: permissionMode -> approvalMode, with
    # acceptEdits -> auto-edit and bypassPermissions -> yolo. No erfana agent
    # sets it, so nothing turns on this today.
    "permissionMode", "hooks", "mcpServers", "skills", "disallowedTools",
]

# Dropped on Qwen but load-bearing on Claude Code, so they stay in the files.
# The value is the reason the loss is acceptable, quoted in docs/hosts.md.
AGENT_FRONTMATTER_DROPPED = {
    "effort": "Claude-only reasoning-effort override; Qwen has no equivalent field",
    "capabilities": "documentation for the agent matcher; never read at runtime",
    "type": "documentation only",
    "file_restrictions": "documentation only; not enforced on either host",
}

# The converter's tool remap, as data, so a check can reproduce what an
# installed agent's `tools:` line says. 0.29.7, CLAUDE_TOOLS_MAPPING.
CLAUDE_TO_QWEN_AGENT_TOOL = {
    "Bash": "Shell", "Read": "ReadFile", "Write": "WriteFile",
    "TodoWrite": "TodoList", "LS": "ListFiles",
    "BashOutput": None, "KillShell": None,   # dropped
}

# Qwen drops an agent outright, with no warning, when its name is over 50
# characters, is not identifier-shaped, or collides with one of these.
QWEN_RESERVED_AGENT_NAMES = [
    "self", "system", "user", "model", "tool", "config", "default", "main",
]
QWEN_AGENT_NAME_MAX = 50

# --- Skill frontmatter -----------------------------------------------------
#
# Qwen's EXTENSION skill parser reads these keys and nothing else. Note
# `allowedTools` in camelCase: erfana writes `allowed-tools:`, so the field is
# never read and erfana's skills get no pre-approved tools on Qwen. Keep the
# hyphenated Claude spelling anyway - Claude Code reads it to pre-approve tools
# (it restricts nothing), and renaming would lose those approvals.
#
# A DIFFERENT parser, parseAgentPluginSkill, reads the hyphenated `allowed-tools`
# and throws "Agent Skills allowed-tools must be a string." on a non-string,
# after which the caller skips the whole skill. It is reached only through
# loadAgentPluginSkills(), i.e. when the manifest declares
# format "agent-plugins-v1". erfana installs as format "qwen", so that path is
# not taken today. (The managed-skill parser is a third thing again: it reads
# camelCase `allowedTools` and requires an ARRAY - the opposite requirement.)
# skills/spec/SKILL.md therefore uses a comma string as insurance:
# latent on both hosts today, one upstream change from silently deleting a
# skill.

SKILL_FRONTMATTER_READ_BY_QWEN = [
    "name", "description", "allowedTools", "argument-hint", "model",
    "when_to_use", "disable-model-invocation", "user-invocable", "paths", "priority",
]

# Not extracted on the extension path. The shipped source calls this an open
# alignment task and only speculates that it may be a security boundary, so it
# is a to-do rather than a settled design and could close in a later release -
# at which point the guards now in hooks/hooks.json would double-register.
SKILL_FRONTMATTER_IGNORED_BY_QWEN = ["hooks"]


def qwen() -> dict:
    """The Qwen host row. Shorthand for the consumers that only need this one."""
    return HOSTS["qwen-code"]


def matcher_partners(matcher: str) -> list:
    """Qwen canonical names a matcher string is missing.

    Splits an unanchored `|` matcher the way Qwen does and returns, for each
    alternative that names a Claude-only tool with a Qwen counterpart, the
    counterpart that is absent. An empty list means the matcher resolves the
    same set of tools on both hosts.
    """
    alternatives = [part.strip() for part in matcher.split("|") if part.strip()]
    missing = []
    for alternative in alternatives:
        partner = CLAUDE_TO_QWEN_TOOL.get(alternative)
        if partner and partner not in alternatives:
            missing.append(partner)
    return missing


# Every tool name a matcher may legitimately name, on either host: the Qwen
# canonicals and their aliases, plus the Claude names above and the handful of
# Claude tools with no Qwen tool behind them.
#
# Gate 14 needs this because `CLAUDE_TO_QWEN_TOOL` alone can only fire on a
# literal key. A typo (`Bsah`), a wrong case (`WRITE`, which Claude matches
# case-sensitively so the hook fires on neither host), or a Claude tool absent
# from the table all sailed through the dual-naming rule while it reported
# success. Anything not in this set is either a mistake or a name the matrix has
# not learned yet - both worth stopping on.
KNOWN_MATCHER_NAMES = set(CLAUDE_TO_QWEN_TOOL) | {
    alias for aliases in TOOL_ALIASES.values() for alias in aliases
} | set(TOOL_ALIASES) | {
    # Claude tools that exist but need no Qwen partner and are not aliases of a
    # Qwen canonical. Extend deliberately.
    "BashOutput",
    "KillShell",
    "MultiEdit",
    "SlashCommand",
    "TodoWrite",
    "ListMcpResources",
    "ReadMcpResource",
}

# Matchers that mean "every tool" on both hosts. Not tool names, and exempt from
# the plain-name rule - a hook that legitimately wants every tool must stay
# expressible.
WILDCARD_MATCHERS = {"", "*"}


# --- Tool capabilities -----------------------------------------------------
#
# What a tool can do, whichever vocabulary names it: Claude names, Qwen display
# names, Qwen canonical names. A review that reads untrusted code must not hold
# a tool that can change files or run commands, and a literal name list cannot
# say that on both hosts - the converter turns `Bash` into `Shell` and `Write`
# into `WriteFile`, so a filter on "Write, Edit, or Bash" let nine shell- or
# write-capable agents through on Qwen (2026-12-10). Gate 2 and the smoke test
# both classify tools through this map; an unknown name is an error there, so
# the map cannot silently fall behind a new tool.

CAPABILITY_READ = "read"
CAPABILITY_WEB = "web"
CAPABILITY_WRITE = "write"
CAPABILITY_SHELL = "shell"
CAPABILITY_AGENT = "agent"
CAPABILITY_OTHER = "other"

_CAPABILITY_BY_CANONICAL = {
    "read_file": CAPABILITY_READ, "grep_search": CAPABILITY_READ,
    "glob": CAPABILITY_READ, "list_directory": CAPABILITY_READ,
    "web_search": CAPABILITY_WEB, "web_fetch": CAPABILITY_WEB,
    "write_file": CAPABILITY_WRITE, "edit": CAPABILITY_WRITE,
    "notebook_edit": CAPABILITY_WRITE, "todo_write": CAPABILITY_OTHER,
    "run_shell_command": CAPABILITY_SHELL, "exec": CAPABILITY_SHELL,
    "agent": CAPABILITY_AGENT, "skill": CAPABILITY_AGENT,
    "ask_user_question": CAPABILITY_OTHER, "exit_plan_mode": CAPABILITY_OTHER,
}

TOOL_CAPABILITY = {}
for _canonical, _capability in _CAPABILITY_BY_CANONICAL.items():
    for _name in TOOL_ALIASES[_canonical]:
        TOOL_CAPABILITY[_name] = _capability
TOOL_CAPABILITY.update({
    # Claude tools with no Qwen alias entry above.
    "MultiEdit": CAPABILITY_WRITE,
    "BashOutput": CAPABILITY_SHELL,
    "KillShell": CAPABILITY_SHELL,
    "LS": CAPABILITY_READ,
})

# Capabilities a reviewer of untrusted text may hold.
READ_ONLY_CAPABILITIES = {CAPABILITY_READ, CAPABILITY_WEB}


def tool_capabilities(tools) -> set:
    """Capabilities of a `tools:` value (list or comma string), any vocabulary.

    `mcp__...` tools are classed as other. An unknown name comes back as
    `unknown:<name>` so a caller can stop on it instead of guessing.
    """
    if isinstance(tools, str):
        tools = [t.strip() for t in tools.split(",")]
    caps = set()
    for tool in tools or []:
        tool = str(tool).strip()
        if not tool:
            continue
        if tool.startswith("mcp__"):
            caps.add(CAPABILITY_OTHER)
            continue
        caps.add(TOOL_CAPABILITY.get(tool, "unknown:" + tool))
    return caps


def is_read_only(tools) -> bool:
    """True when every tool reads or searches the web, and none is unknown.

    An agent with no `tools:` line inherits every tool, so it is never
    read-only: pass `None` and this returns False.
    """
    if tools is None:
        return False
    caps = tool_capabilities(tools)
    return bool(caps) and caps <= READ_ONLY_CAPABILITIES


def converted_tools(tools) -> list:
    """The `tools:` list as Qwen's converter writes it into the installed agent."""
    if isinstance(tools, str):
        tools = [t.strip() for t in tools.split(",") if t.strip()]
    out = []
    for tool in tools or []:
        mapped = CLAUDE_TO_QWEN_AGENT_TOOL.get(tool, tool)
        if mapped is not None:
            out.append(mapped)
    return out
