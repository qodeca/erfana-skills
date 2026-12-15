# mdlinks

Finds broken relative links in Markdown files. Web links (`https:`, `mailto:` and so on) are skipped.

## Requirements

Node.js 16 or later.

## Use it

```bash
npx mdlinks docs README.md
```

With no arguments it checks every `.md` file under the current folder, skipping `node_modules` and dot-folders. It exits `1` when a link is broken, `2` on an unknown option or too many files, and `0` otherwise.

| Option | Effect |
|---|---|
| `--json` | print the broken links as a JSON array |
| `--fix` | comment out each broken link in place (`--write` does the same) |

## As a library

```js
const { markdownFiles, checkFile } = require('mdlinks')
```

The library code is in `lib/index.js`. See [docs/ci.md](docs/ci.md) to run it in CI.
