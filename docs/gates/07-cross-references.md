# Gate 7 – cross-references resolve

Check that every cross-reference in `skills/*/SKILL.md`, `skills/*/references/*.md`, `agents/*.md`, or `commands/*.md` resolves to a real file. This gate walks each source file and verifies every cited path exists: passes 1 and 2 resolve from the file's own folder, pass 3 from the plugin root.

The algorithm runs in three passes to keep false positives at zero:

1. **SKILL.md structural sections** (`## References`, `## Scripts`, `## Examples`, `## Assets`, `## Demos`, plus the variants `## See also`, `## Related`, `## Related references`). Inside those sections only, extract the FIRST backtick-wrapped token from each `-` bullet. Subsequent backticks describe the path; treating them as paths trips the regex on names like `` `<deck-stage>` `` or `` `c2-slides-pptx.html` ``. Code fences (```...```) inside the section are skipped.
2. **Markdown links anywhere** in any SKILL.md, `references/*.md`, `agents/*.md` (the plugin-root agent prompts; v4.0.0+), or `commands/*.md` (only to catch a stray relative link: such a link is wrong in a command, because the host resolves it from the user's project; commands name skill files through pass 3). `[text](path)` syntax is unambiguous, so descriptive prose citing a filename in backticks cannot trip it. This pass catches genuine broken links inside reference prose and inside agent prompts without the false-positive risk of a bare-backtick walk.

3. **Plugin-root paths** (v10.6.0): every `${CLAUDE_PLUGIN_ROOT}/<path>` (or `$CLAUDE_PLUGIN_ROOT/<path>`) in a command, SKILL.md, reference, or agent must be a file git tracks, inside the plugin – an absolute path or one that climbs out with `..` fails. Trailing punctuation is trimmed, and a placeholder or glob (`<`, `*`, `?`, `[`) is skipped. Substitution is confirmed only in **command bodies** (Claude Code 2.1.341 and Qwen Code 0.29.7): a command has no other way to name a skill reference, and a relative link in a command is resolved from the user's project, not the plugin. The other file kinds are scanned so a path stays correct, not because the host fills the variable in there.

Glob patterns (`*`, `?`, `[`) and externally-resolved targets (`http://`, `https://`, `#`, `mailto:`) are skipped in passes 1 and 2.

## Implementation

```bash
python3 <<'PYEOF'
import os, re, glob, sys

HEADING = re.compile(r'^##\s+(References|Scripts|Examples|Assets|Demos|See also|Related|Related references)\s*:?\s*$', re.I)
ANY_HEADING = re.compile(r'^##\s+')
FENCE = re.compile(r'^```')
BULLET_FIRST_BACKTICK = re.compile(r'^\s*-\s+`([^`]+)`')
MD_LINK = re.compile(r'\[[^\]]*\]\(([^)]+)\)')

def is_internal_path(p):
    if any(p.startswith(x) for x in ('http://', 'https://', '#', 'mailto:')):
        return False
    if any(c in p for c in '*?['):
        return False
    if not re.search(r'\.(md|jsx|js|mjs|py|sh|html|json|svg|mp3|mp4|png)$', p):
        return False
    return True

issues, seen = [], set()

for src in sorted(glob.glob('skills/*/SKILL.md')):
    skill_dir = os.path.dirname(src)
    in_section = in_fence = False
    for line in open(src, encoding='utf-8'):
        if FENCE.match(line):
            in_fence = not in_fence; continue
        if in_fence: continue
        if HEADING.match(line):
            in_section = True; continue
        if ANY_HEADING.match(line):
            in_section = False; continue
        if not in_section: continue
        m = BULLET_FIRST_BACKTICK.match(line)
        if not m: continue
        p = m.group(1).strip()
        if not is_internal_path(p): continue
        key = (src, p)
        if key in seen: continue
        seen.add(key)
        if not os.path.exists(os.path.normpath(os.path.join(skill_dir, p))):
            issues.append((src, p))

agents_md = glob.glob('agents/*.md')
commands_md = glob.glob('commands/*.md')
for src in sorted(glob.glob('skills/*/SKILL.md') + glob.glob('skills/*/references/*.md') + agents_md + commands_md):
    base = os.path.dirname(src)
    for m in MD_LINK.finditer(open(src, encoding='utf-8').read()):
        p = m.group(1).split()[0]
        if not is_internal_path(p): continue
        key = (src, p)
        if key in seen: continue
        seen.add(key)
        if not os.path.exists(os.path.normpath(os.path.join(base, p))):
            issues.append((src, p))

if issues:
    print(f'FAIL: {len(issues)} broken cross-references')
    for src, p in issues: print(f'  {p}  (in {src})')
    sys.exit(1)
print(f'PASS: {len(seen)} cross-references resolve')
PYEOF
```

The block above shows passes 1 and 2. Pass 3 (plugin-root paths) runs after them in the same script; its code is in `scripts/run-all-gates.sh` under the comment `Pass 3 (v10.6.0)`.

## Limitations

The pass-2 glob is `skills/*/references/*.md` – **plural**. A skill that spelled the directory in the singular, `reference/`, would have every link inside those files unchecked; `issue` did until its brief rebuild moved everything to `references/`. The claim in the intro that pass 2 "catches genuine broken links inside reference prose" holds for the plural spelling only.

The same glob list covers only `SKILL.md`, `references/*.md`, the plugin-root `agents/*.md`, and `commands/*.md`, so links **originating** in any other folder are unchecked no matter where they point. Two such folders ship today: `skills/report/examples/` and every `skills/*/templates/` folder (top level and nested). No shipped skill uses `phases/` or `operations/` since `issue` was rebuilt as a brief.

History: before the brief rebuild, the `issue` skill's `reference/`, `operations/`, `phases/`, and `examples/` files (including the Implement hardening of PR #24) sat in this blind spot and were covered by a **manual link-resolution pass** instead – [`../known-caveats.md`](../known-caveats.md) records that gap as an accepted risk. Those folders no longer exist. Still outside the glob today: `skills/report/examples/` and all templates, including the nested ones under `skills/issue/templates/*/` and `skills/spec/templates/t3-lite-spec/` / `t4-standard-spec/`.

Widening the glob is a code change to `scripts/run-all-gates.sh`, deliberately not made here: this file documents the limit so the gate doc does not contradict the accepted caveat.

## Pass criteria

`PASS: <N> cross-references resolve`, with `N` about 115 against current content (all three passes) (v7.0.0 removed the design skills and the brand-prose glob, which dropped the count from about 84 for a while). The first-backtick-only rule is a content-shape contract: when authoring SKILL.md, write each path as the leading backtick of its bullet; if you need two real paths in one line, split into two bullets.
