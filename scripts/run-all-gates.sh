#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
# SPDX-License-Identifier: GPL-3.0-only
# run-all-gates.sh — single-command runner for the verification gates in docs/verification-gates.md.
# Used both pre-commit and in CI (.github/workflows/verify.yml).
# Exit non-zero on the first failure.

set -euo pipefail

cd "$(dirname "$0")/.."

echo "=== Gate 1 — zero CJK ==="
python3 <<'PYEOF'
import os, re, sys
CJK = re.compile(r'[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]')
EXTS = {'.md','.json','.html','.js','.mjs','.jsx','.py','.sh','.svg','.yml','.yaml'}
SKIP = {'.git','node_modules','_translation-scratch','temp'}
hits = []
for root, dirs, files in os.walk('.'):
    dirs[:] = [d for d in dirs if d not in SKIP]
    for f in files:
        if os.path.splitext(f)[1] not in EXTS and f != '.gitignore': continue
        p = os.path.join(root, f)
        try: c = open(p, encoding='utf-8', errors='replace').read()
        except: continue
        m = CJK.findall(c)
        if m: hits.append((p, len(m)))
if hits:
    print(f'FAIL: {len(hits)} files with CJK')
    for p, n in hits: print(f'  {p}: {n}')
    sys.exit(1)
print('PASS: no CJK')
PYEOF

echo "=== Gate 2 — YAML frontmatter (skills + agents) ==="
python3 <<'PYEOF'
import yaml, glob, os, sys, re
sys.path.insert(0, 'scripts/_lib')
from gate2_detector import scan as reasoning_display_scan
ok = True

# First-person voice patterns (Section 12.1)
FIRST_PERSON = re.compile(r"\b(I can help|You can use|I'll help|I will help)\b", re.IGNORECASE)

# Quoted-phrase trigger detection (Section 12.2)
QUOTED_PHRASE = re.compile(r'"[^"]{3,}"')

def read_text(fp):
    """utf-8 read with explicit failure reporting (matches Gate 1's convention)."""
    try:
        with open(fp, encoding='utf-8') as fh:
            return fh.read()
    except OSError as e:
        print(f'FAIL: {fp} unreadable: {e}')
        return None

def parse_frontmatter(fp, text):
    """Return the frontmatter mapping, or None (with FAIL printed) when absent/invalid."""
    parts = text.split('---')
    if len(parts) < 3:
        print(f'FAIL: {fp} has no YAML frontmatter')
        return None
    m = yaml.safe_load(parts[1])
    if not isinstance(m, dict):
        print(f'FAIL: {fp} frontmatter is not a YAML mapping')
        return None
    return m

def report_reasoning_display(fp, text, section):
    """Reasoning-display detection (Section 12.7 / 13.5, v6.3.0) via scripts/_lib/gate2_detector.py.
    Scans the FULL file text, so reported line numbers are absolute."""
    hits, stale = reasoning_display_scan(text)
    for ln, snippet in hits:
        print(f'WARN: {fp}:{ln} instructs reasoning display: "{snippet}" — trips the Claude 5 reasoning_extraction refusal classifier (Section {section})')
    for ln in stale:
        print(f'WARN: {fp}:{ln} stale gate2-allow comment (covers no reasoning-display match) — remove it')

# Model pins (v10.5.0, items 12.5 / 13.2). Qwen Code sends a pinned value such
# as `opus` to the user's provider unchanged; a non-Claude provider rejects it
# with a 400 and no Qwen setting overrides a pin. An agent omits the field
# entirely: on Claude Code `model: inherit` outranks CLAUDE_CODE_SUBAGENT_MODEL,
# so only an absent field lets the user pick one model for every subagent. A
# skill may write `inherit` (it sets the turn's model, not a subagent's).
# Pinned both ways by tests/gate-02-model-fixtures.
def model_pin_problem(m, kind):
    if 'model' not in m:
        return None
    value = m['model']
    if kind == 'skill':
        if value == 'inherit':
            return None
        return (f'sets `model:` to {value!r} – delete the line or write `inherit` '
                f'(a pinned model fails on Qwen Code with a non-Claude provider; skill-standard.md 12.5)')
    return (f'has a `model:` line (value {value!r}) – delete it; an agent with no `model` '
            f'runs on the session model on both hosts and honours CLAUDE_CODE_SUBAGENT_MODEL, '
            f'which `inherit` overrides (agent-standard.md section 7)')

# Skills: require name + description; description checks include model patterns (added v4.2.0).
for fp in sorted(glob.glob('skills/*/SKILL.md')):
    text = read_text(fp)
    if text is None:
        ok = False
        continue
    m = parse_frontmatter(fp, text)
    if m is None:
        ok = False
        continue
    if 'name' not in m:
        print(f'FAIL: {fp} missing name field')
        ok = False
    if 'description' not in m:
        print(f'FAIL: {fp} missing description field')
        ok = False
    if 'description' in m and len(m['description']) > 500:
        print(f'WARN: {fp} description is {len(m["description"])} chars (>500); review for workflow language')
    problem = model_pin_problem(m, 'skill')
    if problem:
        print(f'FAIL: {fp} {problem}')
        ok = False

    # Model patterns, Section 12 (added v4.2.0; soft warnings)
    desc = m.get('description', '')
    when = m.get('when_to_use', '') or ''
    combined_len = len(desc) + len(when)

    # 12.1: first-person voice
    if FIRST_PERSON.search(desc) or FIRST_PERSON.search(when):
        print(f'WARN: {fp} description uses first-person voice ("I can help" / "You can use" / "I\'ll help"); rewrite to third-person (Section 12.1)')

    # 7.4 / 12.3 (corrected): combined limit per Anthropic docs
    if combined_len > 1536:
        print(f'WARN: {fp} description+when_to_use combined is {combined_len} chars (Anthropic limit 1,536, item 7.4)')

    # 12.2: ≥3 quoted activation phrases in when_to_use
    if when:
        triggers = QUOTED_PHRASE.findall(when)
        if len(triggers) < 3:
            print(f'WARN: {fp} when_to_use has {len(triggers)} quoted trigger phrases (recommended ≥3, Section 12.2)')

    # 12.7 (v6.3.0): reasoning-display instructions
    report_reasoning_display(fp, text, '12.7')

    # Cross-host skill frontmatter (v7.1.0). Qwen Code's agent-plugin skill
    # parser throws "Agent Skills allowed-tools must be a string." on a YAML
    # flow sequence and the caller then skips the ENTIRE skill. That parser is
    # reached only for a manifest declaring format "agent-plugins-v1"; erfana
    # installs as format "qwen", so today the flow shape is latent on BOTH
    # hosts -- one upstream change from deleting a skill, not currently fatal.
    # argument-hint is a weaker case: Qwen silently ignores a non-string rather
    # than throwing. Both are kept as FAILs because a string costs nothing and
    # the failure mode is a skill that is simply absent.
    for key in ('allowed-tools', 'argument-hint'):
        if key in m and not isinstance(m[key], str):
            print(f'FAIL: {fp} {key} is a {type(m[key]).__name__}, not a string. '
                  f"Qwen Code's strict validator rejects the whole skill; use a "
                  f'comma-separated string.')
            ok = False

    # CLAUDE.md hard constraint, previously enforced by nothing: fact-check runs
    # are user-requested only.
    if fp == 'skills/fact-checking/SKILL.md' and m.get('disable-model-invocation') is not True:
        print(f'FAIL: {fp} must keep `disable-model-invocation: true` '
              f'(CLAUDE.md hard constraint; fact-check runs are user-invoked only)')
        ok = False

    print(f'  {fp} → name={m.get("name", "?")}')

# Agents: require name + description; invariant: name == filename basename.
# Plus model patterns: warn if effort is missing on skill-owned checking agents; fail on any `model` line; warn if deprecated APIs declared.
# Detection: deprecated APIs as YAML-style keys at start of line (with optional indent), NOT mentions
# inside backticks/code-references (e.g. "Grep -nE \"temperature:|...\"" in detection regexes).
# Match: `temperature: 0.7` (line-start, key:value)
# Skip: `... "temperature:" ...` (mention inside string)
DEPRECATED_API = re.compile(r'^\s{0,4}(temperature|top_p|top_k|budget_tokens)\s*:\s*\S', re.IGNORECASE | re.MULTILINE)

# Body of an agent file: everything after the closing frontmatter fence.
# Line-anchored, so a '---' inside a frontmatter value does not move it.
FM_FENCE = re.compile(r'^---\s*$', re.MULTILINE)
def agent_body(text):
    fences = list(FM_FENCE.finditer(text.lstrip('\ufeff')))
    if len(fences) >= 2 and fences[0].start() == 0:
        return text.lstrip('\ufeff')[fences[1].end():]
    return text

SKILL_PREFIXES = ('agent', 'skill', 'article', 'report', 'spec', 'issue', 'fact-checking', 'lens')
CHECKER_ROLES = ('-reviewer', '-checker', '-validator', '-verifier')
def is_skill_checker(name):
    return name.startswith(tuple(p + '-' for p in SKILL_PREFIXES)) and name.endswith(CHECKER_ROLES)

TOP_BAR = 'You work at the level of the top 1% of'
ABBREV = re.compile(r'\b(?:e\.g|i\.e|etc|vs|cf|approx)\.', re.IGNORECASE)
SENTENCE_END = re.compile(r'[.!?]["\')*\]]*(?=\s|$)')
def top_bar_problem(body):
    """None when the body opens with the top 1% sentence followed by a
    concrete bar; otherwise the reason it does not."""
    body = re.sub(r'<!--.*?-->', '', body, flags=re.S)
    lines = [l.strip() for l in body.splitlines()]
    idx = None
    for i, l in enumerate(lines):
        l = re.sub(r'^<context\b[^>]*>\s*', '', l)
        lines[i] = l
        if l and not l.startswith('#'):
            idx = i
            break
    if idx is None:
        return 'agent has no prompt body (top 1% bar, agent-standard.md section 6)'
    if not lines[idx].startswith(TOP_BAR):
        return (f'prompt does not open with "{TOP_BAR} <field>." '
                f'(top 1% bar, agent-standard.md section 6)')
    # The bar: the rest of the paragraph, or the next paragraph or list when
    # the sentence stands alone.
    block, seen_text = [], False
    for l in lines[idx:]:
        if not l:
            if seen_text and len(block) > 1:
                break
            continue
        if l.startswith('#') or (l.startswith('<') and not l.startswith('<<')):
            break
        block.append(l)
        seen_text = True
    text = ABBREV.sub('', ' '.join(block))
    text = re.sub(r'\.{2,}', ' ', text)
    first = SENTENCE_END.search(text)
    rest = text[first.end():] if first else ''
    if len(re.findall(r'[A-Za-z]{2,}', rest)) < 8:
        return ('top 1% sentence has no concrete bar after it '
                '(two to four lines on what that level means for the job)')
    return None

# Cross-host agent-name rules, sourced from the one module that knows the hosts.
sys.path.insert(0, 'scripts')
from _lib.host_matrix import (QWEN_AGENT_NAME_MAX, QWEN_RESERVED_AGENT_NAMES,
                              tool_capabilities, is_read_only, converted_tools)
AGENT_NAME_SHAPE = re.compile(r'^[A-Za-z0-9_-]+$')

# Nested per-skill agents (skills/*/agents/*.md) were outside this loop, so the
# Qwen name rules - the ones whose failure mode is "the agent silently is not
# there" - covered 87 of the 98 shipped agents. They also escaped the
# name==basename invariant.
AGENT_GLOBS = ['agents/*.md', 'skills/*/agents/*.md']
agent_files = sorted(set(fp for g in AGENT_GLOBS for fp in glob.glob(g)))
if agent_files:
    for fp in agent_files:
        text = read_text(fp)
        if text is None:
            ok = False
            continue
        m = parse_frontmatter(fp, text)
        if m is None:
            ok = False
            continue
        if not isinstance(m.get('name'), str) or not m['name'].strip():
            print(f'FAIL: {fp} name is missing, empty or not a string '
                  f'({m.get("name")!r}); both hosts drop the agent')
            ok = False
        if 'description' not in m:
            print(f'FAIL: {fp} missing description field')
            ok = False
        expected = os.path.basename(fp)[:-3]
        if isinstance(m.get('name'), str) and m['name'] and m['name'] != expected:
            print(f'FAIL: {fp} name "{m.get("name")}" does not match basename "{expected}"')
            ok = False

        # Item 13.1: effort on skill-owned checking agents (reviewer, checker,
        # validator, verifier roles). Omitting effort is valid in general;
        # plugin checkers declare it so role intent is auditable
        # (agent-standard.md section 7). Soft warning.
        if is_skill_checker(expected) and 'effort' not in m:
            print(f'WARN: {fp} missing `effort` field (skill-owned checking agents declare it; agent-standard.md section 7)')

        # Item 13.2 (revised v10.5.0): no `model` line at all. See
        # model_pin_problem() above. Hard failure.
        problem = model_pin_problem(m, 'agent')
        if problem:
            print(f'FAIL: {fp} {problem}')
            ok = False

        # Item 13.4: deprecated APIs in agent body
        body = agent_body(text)
        if DEPRECATED_API.search(body):
            match = DEPRECATED_API.search(body)
            print(f'WARN: {fp} body contains deprecated API reference "{match.group(0)}" — deprecated on Opus 4.7 and later / Claude 5 models (Section 13.3/13.4)')

        # Item 13.5 (v6.3.0): reasoning-display instructions
        report_reasoning_display(fp, text, '13.5')

        # Top 1% bar (house rule, agent-standard.md section 6). Logic lives in
        # top_bar_problem() so tests/gate-02-top-bar-fixtures can pin it.
        problem = top_bar_problem(body)
        if problem:
            print(f'FAIL: {fp} {problem}')
            ok = False

        # Tool capabilities (v10.6.0): every tool an agent lists must be known
        # to the capability map in scripts/_lib/host_matrix.py, so the
        # read-only pool check below cannot be fooled by a name it does not know.
        unknown = sorted(c[len('unknown:'):] for c in tool_capabilities(m.get('tools') or [])
                         if c.startswith('unknown:'))
        if unknown:
            print(f'FAIL: {fp} lists tools the capability map does not know: {", ".join(unknown)} '
                  f'(add them to TOOL_ALIASES or TOOL_CAPABILITY in scripts/_lib/host_matrix.py)')
            ok = False

        # Cross-host agent name rules (v7.1.0). Qwen Code's converter drops an
        # agent whose name is over 50 characters, is not identifier-shaped, or
        # collides with one of its reserved names -- silently, with no error,
        # so the agent simply is not there. These are FAILs, not warnings: a
        # missing agent is a missing capability, not a style nit.
        agent_name = m['name'] if isinstance(m.get('name'), str) else ''
        if len(agent_name) > QWEN_AGENT_NAME_MAX:
            print(f'FAIL: {fp} name is {len(agent_name)} chars (Qwen Code drops '
                  f'agents over {QWEN_AGENT_NAME_MAX}); shorten it')
            ok = False
        if agent_name and not AGENT_NAME_SHAPE.match(agent_name):
            print(f'FAIL: {fp} name "{agent_name}" is not identifier-shaped '
                  f'(letters, digits, hyphen, underscore); Qwen Code drops it')
            ok = False
        if agent_name.lower() in QWEN_RESERVED_AGENT_NAMES:
            print(f'FAIL: {fp} name "{agent_name}" is a Qwen Code reserved agent '
                  f'name ({", ".join(QWEN_RESERVED_AGENT_NAMES)}); rename it')
            ok = False

        print(f'  {fp} → name={m.get("name", "?")}')

# Top 1% bar fixtures: every valid/ file passes top_bar_problem(), every
# invalid/ file fails it. Pins the detector against regressions both ways.
TBDIR = 'tests/gate-02-top-bar-fixtures'
if not os.path.isdir(TBDIR):
    print(f'FAIL: {TBDIR} missing - top 1% bar fixtures are required')
    ok = False
else:
    for kind in ('valid', 'invalid'):
        for fp in sorted(glob.glob(f'{TBDIR}/{kind}/*.md')):
            problem = top_bar_problem(agent_body(read_text(fp) or ''))
            if kind == 'valid' and problem:
                print(f'FAIL: top 1% bar false positive in {fp}: {problem}')
                ok = False
            if kind == 'invalid' and not problem:
                print(f'FAIL: top 1% bar missed {fp}')
                ok = False
    print(f'  top 1% bar fixtures: {len(glob.glob(TBDIR + "/*/*.md"))} checked')

# Model pin fixtures: every valid/ file passes model_pin_problem(), every
# invalid/ file fails it, for agents and for skills.
MPDIR = 'tests/gate-02-model-fixtures'
if not os.path.isdir(MPDIR):
    print(f'FAIL: {MPDIR} missing - model pin fixtures are required')
    ok = False
else:
    checked = 0
    for kind in ('agent', 'skill'):
        for verdict in ('valid', 'invalid'):
            for fp in sorted(glob.glob(f'{MPDIR}/{kind}/{verdict}/*.md')):
                checked += 1
                fm = parse_frontmatter(fp, read_text(fp) or '')
                if fm is None:
                    ok = False
                    continue
                problem = model_pin_problem(fm, kind)
                if verdict == 'valid' and problem:
                    print(f'FAIL: model pin false positive in {fp}: {problem}')
                    ok = False
                if verdict == 'invalid' and not problem:
                    print(f'FAIL: model pin check missed {fp}')
                    ok = False
    if checked == 0:
        print(f'FAIL: {MPDIR} holds no fixtures')
        ok = False
    print(f'  model pin fixtures: {checked} checked')

# Read-only reviewer pools (v10.6.0). A command or skill that starts reviewers
# over untrusted text lists them in an `erfana:read-only-pool` comment. Every
# agent named there must exist and must be read-only by capability - reading
# and web search only - both as written and as Qwen's converter rewrites its
# tools (Bash -> Shell, Write -> WriteFile), where a filter on literal names
# once let shell- and write-capable agents through.
POOL_RE = re.compile(r'<!--\s*erfana:read-only-pool:\s*(.*?)\s*-->')
POOL_GLOBS = ['commands/*.md', 'skills/*/SKILL.md', 'skills/*/references/*.md']
POOL_REQUIRED = ['commands/lens-review.md', 'commands/doc-update.md', 'skills/expert-panel/SKILL.md']
pool_files = {}
for g in POOL_GLOBS:
    for fp in sorted(glob.glob(g)):
        names = [n.strip() for mm in POOL_RE.finditer(read_text(fp) or '')
                 for n in mm.group(1).split(',') if n.strip()]
        if names:
            pool_files[fp] = names
for fp in POOL_REQUIRED:
    if fp not in pool_files:
        print(f'FAIL: {fp} has no erfana:read-only-pool comment - it starts reviewers over untrusted text')
        ok = False
pool_checked = 0
for fp, names in pool_files.items():
    for name in names:
        pool_checked += 1
        afp = f'agents/{name}.md'
        if not os.path.isfile(afp):
            print(f'FAIL: {fp} read-only pool names {name}, but {afp} does not exist')
            ok = False
            continue
        am = parse_frontmatter(afp, read_text(afp) or '')
        tools = am.get('tools') if am else None
        if not is_read_only(tools):
            caps = sorted(tool_capabilities(tools or [])) if tools else ['all tools (no tools: line)']
            print(f'FAIL: {fp} read-only pool names {name}, which can {", ".join(caps)} - '
                  f'pool agents may only read and search the web')
            ok = False
        elif not is_read_only(converted_tools(tools)):
            print(f'FAIL: {name} is read-only as written but not after Qwen converts its tools '
                  f'({", ".join(converted_tools(tools))})')
            ok = False
print(f'  read-only pools: {len(pool_files)} files, {pool_checked} entries checked')

# Capability self-test: the classifier must reach the same verdict whichever
# host vocabulary names a tool.
CAPABILITY_CASES = [
    (['Read', 'Grep', 'Glob'], True), (['ReadFile', 'Grep', 'Glob'], True),
    (['read_file', 'grep_search', 'glob'], True), (['Read', 'WebSearch', 'WebFetch'], True),
    (['Read', 'Bash'], False), (['ReadFile', 'Shell'], False), (['read_file', 'run_shell_command'], False),
    (['Read', 'Write'], False), (['Read', 'WriteFile'], False), (['Read', 'Edit'], False),
    (['Read', 'MultiEdit'], False), (['Exec'], False), (['Read', 'Agent'], False),
    (['Read', 'NoSuchTool'], False), ([], False), (None, False), ('Read, Grep', True), ('Read, Bash', False),
]
for tools, expected in CAPABILITY_CASES:
    if is_read_only(tools) != expected:
        print(f'FAIL: capability self-test: is_read_only({tools!r}) should be {expected}')
        ok = False

# Widened reasoning-display sweep (v6.3.0): instructional prose beyond SKILL.md and plugin-root
# agents — nested agents, references, templates, guides, validation, examples, slash commands.
EXTRA_GLOBS = ['skills/*/agents/*.md', 'skills/*/references/*.md', 'skills/*/templates/*.md',
               'skills/*/guides/*.md', 'skills/*/validation/*.md', 'skills/*/examples/*.md',
               'commands/*.md']
extra_files = sorted(set(fp for g in EXTRA_GLOBS for fp in glob.glob(g)))
for fp in extra_files:
    text = read_text(fp)
    if text is None:
        ok = False
        continue
    report_reasoning_display(fp, text, '12.7')
print(f'  reasoning-display sweep covered {len(extra_files)} additional prose files')

if not ok: sys.exit(1)
print('PASS: all skill and agent frontmatters valid')
PYEOF

echo "=== Gate 2 — reasoning-display detector fixtures ==="
python3 <<'PYEOF'
import glob, os, sys
sys.path.insert(0, 'scripts/_lib')
from gate2_detector import scan

ok = True
FIXDIR = 'tests/gate-02-fixtures'
if not os.path.isdir(FIXDIR):
    print(f'FAIL: {FIXDIR} missing — detector fixtures are required')
    sys.exit(1)

# Valid fixtures: must produce zero hits and zero stale allows.
for fp in sorted(glob.glob(f'{FIXDIR}/valid/*.md')):
    with open(fp, encoding='utf-8') as fh:
        hits, stale = scan(fh.read())
    for ln, snippet in hits:
        print(f'FAIL: false positive in {fp}:{ln}: "{snippet}"')
        ok = False
    for ln in stale:
        print(f'FAIL: stale-allow misfire in {fp}:{ln}')
        ok = False

# Invalid fixtures: hits must equal the expected.txt manifest exactly (file:line per line).
expected = set()
with open(f'{FIXDIR}/invalid/expected.txt', encoding='utf-8') as fh:
    for raw in fh:
        raw = raw.strip()
        if raw and not raw.startswith('#'):
            expected.add(raw)
actual = set()
for fp in sorted(glob.glob(f'{FIXDIR}/invalid/*.md')):
    with open(fp, encoding='utf-8') as fh:
        hits, _stale = scan(fh.read())
    for ln, _snippet in hits:
        actual.add(f'{os.path.basename(fp)}:{ln}')
for miss in sorted(expected - actual):
    print(f'FAIL: expected detection missing (false negative): {miss}')
    ok = False
for extra in sorted(actual - expected):
    print(f'FAIL: unexpected detection (not in manifest): {extra}')
    ok = False

if not ok: sys.exit(1)
print(f'PASS: detector fixtures — {len(expected)} expected detections hit, no false positives')
PYEOF

echo "=== Gate 3 — JSON parse ==="
# The failing command must NOT be the left operand of `&&`: that suppresses
# `set -e`, so a malformed manifest printed its parse error and the suite
# carried on to report ALL GATES PASSED. Same shape as the Gate 4 widening.
for f in .claude-plugin/plugin.json .claude-plugin/marketplace.json; do
    if python3 -m json.tool "$f" > /dev/null; then
        echo "  PASS: $f"
    else
        echo "  FAIL: $f is not valid JSON"
        exit 1
    fi
done

echo "=== Gate 4 — script syntax ==="
python3 <<'PYEOF'
import ast
import glob
import sys

# Every module under scripts/_lib, not just the detector. The shared libs are
# imported by gates and generators that run late in the suite, so a syntax
# error there would otherwise surface as a confusing failure inside whichever
# gate imported it first rather than as a syntax problem.
modules = sorted(glob.glob('scripts/_lib/*.py'))
if not modules:
    sys.exit('  FAIL: no modules found under scripts/_lib/')
for path in modules:
    with open(path, encoding='utf-8') as fh:
        try:
            ast.parse(fh.read(), filename=path)
        except SyntaxError as exc:
            sys.exit(f'  FAIL: {path}: {exc}')
    print(f'  PASS: {path}')
PYEOF

echo "=== Gate 7 — cross-references resolve ==="
python3 <<'PYEOF'
import os, re, glob, sys

# Section heading allowlist. New variants surface as added false-negatives at
# review time; extend the allowlist when authoring conventions evolve.
HEADING = re.compile(r'^##\s+(References|Scripts|Examples|Assets|Demos|See also|Related|Related references)\s*:?\s*$', re.I)
ANY_HEADING = re.compile(r'^##\s+')
FENCE = re.compile(r'^```')
BULLET_FIRST_BACKTICK = re.compile(r'^\s*-\s+`([^`]+)`')
MD_LINK = re.compile(r'\[[^\]]*\]\(([^)]+)\)')

def is_internal_path(p):
    if any(p.startswith(x) for x in ('http://', 'https://', '#', 'mailto:')):
        return False
    if any(c in p for c in '*?['):  # glob pattern, documentation shorthand
        return False
    if not re.search(r'\.(md|jsx|js|mjs|py|sh|html|json|svg|mp3|mp4|png)$', p):
        return False
    return True

issues = []
seen = set()

# Pass 1: SKILL.md structural sections — first-backtick of each bullet only.
# Subsequent backticks on a bullet line describe the path, they are not new paths.
for src in sorted(glob.glob('skills/*/SKILL.md')):
    skill_dir = os.path.dirname(src)
    in_section = False
    in_fence = False
    for line in open(src, encoding='utf-8'):
        if FENCE.match(line):
            in_fence = not in_fence
            continue
        if in_fence:
            continue
        if HEADING.match(line):
            in_section = True
            continue
        if ANY_HEADING.match(line):
            in_section = False
            continue
        if not in_section:
            continue
        m = BULLET_FIRST_BACKTICK.match(line)
        if not m:
            continue
        p = m.group(1).strip()
        if not is_internal_path(p):
            continue
        full = os.path.normpath(os.path.join(skill_dir, p))
        key = (src, p)
        if key in seen:
            continue
        seen.add(key)
        if not os.path.exists(full):
            issues.append((src, p))

# Pass 2: every SKILL.md, references/*.md, and agents/*.md — markdown link syntax
# anywhere. This catches genuine broken links inside reference prose and inside
# agent prompts without false positives; [text](path) markdown link syntax is
# unambiguous, unlike bare backticks.
agents_md = glob.glob('agents/*.md')
# commands/*.md too (v10.6.0): commands link into skill references such as
# skills/expert-panel/references/fan-out.md, and a moved file must fail here.
commands_md = glob.glob('commands/*.md')
for src in sorted(glob.glob('skills/*/SKILL.md') + glob.glob('skills/*/references/*.md') + agents_md + commands_md):
    base_dir = os.path.dirname(src)
    content = open(src, encoding='utf-8').read()
    for m in MD_LINK.finditer(content):
        p = m.group(1).split()[0]  # ignore optional title
        if not is_internal_path(p):
            continue
        full = os.path.normpath(os.path.join(base_dir, p))
        key = (src, p)
        if key in seen:
            continue
        seen.add(key)
        if not os.path.exists(full):
            issues.append((src, p))

# Pass 3 (v10.6.0): plugin-root paths in commands, skills, and agents. Both
# hosts fill in ${CLAUDE_PLUGIN_ROOT} in a command body (checked on Claude Code
# 2.1.341 and Qwen Code 0.29.7), and a command has no other way to name a skill
# reference. The path must stay inside the plugin and be a tracked file, so it
# ships. Placeholders and globs (<, *, ?, [) are skipped; trailing punctuation
# is trimmed; the form without braces is checked too.
import subprocess
ROOT_REF = re.compile(r'\$\{?CLAUDE_PLUGIN_ROOT\}?/([^\s`)\'"]+)')
tracked = set(subprocess.run(['git', 'ls-files'], capture_output=True, text=True).stdout.splitlines())
for src in sorted(glob.glob('commands/*.md') + glob.glob('skills/*/SKILL.md') +
                  glob.glob('skills/*/references/*.md') + glob.glob('agents/*.md')):
    for m in ROOT_REF.finditer(open(src, encoding='utf-8').read()):
        raw = m.group(1).rstrip('.,;:*]>')
        if not raw or any(c in raw for c in '<*?['):
            continue
        key = (src, '${CLAUDE_PLUGIN_ROOT}/' + raw)
        if key in seen:
            continue
        seen.add(key)
        p = os.path.normpath(raw)
        if os.path.isabs(raw) or p == '..' or p.startswith('..' + os.sep) or p not in tracked:
            issues.append(key)

if issues:
    print(f'  FAIL: {len(issues)} broken cross-references')
    for src, p in issues:
        print(f'    {p}  (in {src})')
    sys.exit(1)
print(f'  PASS: {len(seen)} cross-references resolve')
PYEOF

echo "=== Gate 10 — git history CJK-free ==="
git log --pretty=%s | python3 -c "
import sys, re
t = sys.stdin.read()
m = re.findall(r'[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]', t)
if m:
    print(f'  FAIL: {len(m)} CJK chars in commit subjects')
    sys.exit(1)
print('  PASS')
"

echo "=== Gate 11 — brand consistency (no qodesign) ==="
hits=$(grep -r -i 'qodesign' skills/ .claude-plugin/ README.md LICENSE CHANGELOG.md SECURITY.md .github/ 2>/dev/null | grep -v 'CHANGELOG.md' || true)
# CHANGELOG retains historical mentions (renames, brand replacements) and is the sole exception.
if [ -n "$hits" ]; then
    echo "FAIL: leftover qodesign strings:"
    echo "$hits"
    exit 1
fi
echo "  PASS: no qodesign strings outside the documented exceptions"

echo "=== Gate 14 — hooks valid ==="
# Validates hooks/hooks.json shape, ${CLAUDE_PLUGIN_ROOT} path discipline,
# script presence + executable + shebang, bash -n clean, and (if shellcheck
# is on PATH) shellcheck clean. Standalone runner under scripts/gate-14-hooks.sh.
bash scripts/gate-14-hooks.sh

echo "=== Gate 16 — verify-completion fixtures + sentinel symmetry ==="
# Replays tests/hooks/verify-completion/*.json through verify-completion.sh,
# asserts each fixture blocks or passes as expected. Also verifies the
# status-template sentinel string is present in both status command files and
# the hook so the allowlist cannot silently drift. Standalone runner under
# scripts/gate-16-hook-fixtures.sh.
bash scripts/gate-16-hook-fixtures.sh

echo "=== Gate 15 — doc-claim sync ==="
# Verifies prose claims about plugin shape stay in sync with the filesystem.
# Three checks: CLAUDE.md "Current version" matches plugin.json; per-skill
# agent counts in CLAUDE.md/README.md/docs/architecture.md match
# `ls skills/*/agents/`; plugin-root agents/ count matches all
# "X shared agents" claims. Standalone runner under scripts/gate-15-doc-claims.sh.
bash scripts/gate-15-doc-claims.sh

echo "=== Gate 17 — publication readiness ==="
bash scripts/gate-17-publication-readiness.sh

echo "=== Gate 18 — skill registry sync ==="
# Reads the committed docs/skill-registry.md and checks it against `ls skills/`
# + `git log`. Hard-fails on a drifted skill list, a duplicate row, or a value
# git cannot account for; warns (without blocking) when dates merely lag, which
# they do by construction between releases. Deliberately NOT a whole-file diff -
# see docs/gates/18-skill-registry.md. Fix with: bash scripts/gen-skill-registry.sh.
# Standalone runner under scripts/gate-18-skill-registry.sh.
bash scripts/gate-18-skill-registry.sh

echo "=== Gate 19 — reference sync ==="
# Regenerates docs/reference.md from the skills, agents, commands, and hooks and
# fails on any byte difference. Safe as a whole-file diff because the page reads
# no git history (see docs/gates/19-reference.md). Fix with:
# bash scripts/gen-reference.sh. Standalone runner: scripts/gate-19-reference.sh.
bash scripts/gate-19-reference.sh

echo "=== Gate 20 — design checker ==="
# Replays rule-breaking pages through the design skill's checker and checks the
# shipped sample. Standalone runner: scripts/gate-20-design-checker.sh.
bash scripts/gate-20-design-checker.sh

echo "=== Gate 21 — cut-waste scanner ==="
# Replays made-up session logs through the cut-waste skill's scanner: planted
# waste is counted and no log content is written. Standalone runner:
# scripts/gate-21-cut-waste.sh.
bash scripts/gate-21-cut-waste.sh

echo "=== Gate 22 — prove-it log checker ==="
# Replays made-up Claude Code and Qwen Code logs through the prove-it skill's
# log checker: false receipts are named and honest work passes. Standalone
# runner: scripts/gate-22-prove-it-log.sh.
bash scripts/gate-22-prove-it-log.sh

echo "=== Gate 23 — report text metrics ==="
# Replays a made-up report through the report skill's text-metrics script:
# exact counts, planted candidates listed, the same numbers on every run.
# Standalone runner: scripts/gate-23-report-text-metrics.sh.
bash scripts/gate-23-report-text-metrics.sh

echo "=== claude plugin validate ==="
if command -v claude > /dev/null; then
    cv_log=$(mktemp)
    if ! claude plugin validate . > "$cv_log" 2>&1; then
        tail -10 "$cv_log"
        rm -f "$cv_log"
        exit 1
    fi
    tail -3 "$cv_log"
    if ! grep -q "Validation passed" "$cv_log"; then
        echo "  FAIL: 'Validation passed' string not found in claude plugin validate output"
        rm -f "$cv_log"
        exit 1
    fi
    rm -f "$cv_log"
else
    echo "  SKIP: claude CLI not available in this environment"
fi

echo
echo "=== ALL GATES PASSED ==="
