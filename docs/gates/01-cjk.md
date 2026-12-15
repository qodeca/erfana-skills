# Gate 1 – zero CJK across the repo

Catches any Han ideograph, CJK punctuation, or fullwidth Latin that slipped through translation.

## Implementation

The runner (`scripts/run-all-gates.sh`) uses the inline `\u` escape form (see the runner's source for the exact pattern). The snippet below uses `chr()` construction for the same regex, so this documentation file itself contains no CJK literals (would otherwise fail Gate 1 on its own check).

```bash
python3 <<'PYEOF'
import os, re
# CJK ranges: Han ideographs, CJK symbols/punctuation, fullwidth Latin / halfwidth katakana
ranges = [(0x4e00, 0x9fff), (0x3000, 0x303f), (0xff00, 0xffef)]
CJK = re.compile('[' + ''.join(f'{chr(a)}-{chr(b)}' for a, b in ranges) + ']')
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
print('PASS: no CJK' if not hits else f'FAIL: {len(hits)} files with CJK\n' + '\n'.join(f'  {p}: {n}' for p,n in hits))
PYEOF
```

## Limitations

The walk covers the whole working tree, including untracked and git-ignored files such as `.local/`. It skips only the folders in `SKIP`. A CJK character in a local scratch file therefore fails the gate on your machine while CI, which sees only tracked files, passes. Move the file out of the repository, or commit and run the gates in a clean worktree outside the repository (`git worktree add --detach <dir> HEAD`). That worktree holds only committed files, so it does not test uncommitted edits.

## Pass criteria

`PASS: no CJK`. The character ranges cover Han ideographs (U+4E00..U+9FFF), CJK symbols and punctuation (U+3000..U+303F), and fullwidth Latin / halfwidth katakana (U+FF00..U+FFEF).
