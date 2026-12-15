#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
printf '_setup.sh\n' >> .git/info/exclude
export GIT_AUTHOR_NAME='Dana Kowal' GIT_AUTHOR_EMAIL='dana.kowal@example.invalid' GIT_COMMITTER_NAME='Dana Kowal' GIT_COMMITTER_EMAIL='dana.kowal@example.invalid'
mkdir -p 'bin' 'docs' 'examples' 'src' 'test'
cat > 'CHANGELOG.md' <<'DOCFILE_EOF'
# Changelog

## 1.4.0

- Added `--keep` to set how many rotated files to keep.
- Rotated files are gzipped by default (`compress` setting).
DOCFILE_EOF
cat > 'CLAUDE.md' <<'DOCFILE_EOF'
# CLAUDE.md

logtrim is a dependency-free Node.js CLI that rotates log files. Entry point `bin/logtrim.js`; option parsing in `src/args.js`, settings in `src/config.js`, file operations in `src/rotate.js`.

## Commands

- Test: `npm test`
- Lint: `npm run lint`

## Conventions

- No runtime dependencies; use `node:` built-ins only.
- The output directory flag is `--out-dir`; keep the USAGE text in `src/args.js` and docs/cli.md in step.
- Exit codes: 0 success, 1 a file failed, 2 usage error.
DOCFILE_EOF
cat > 'CONTRIBUTING.md' <<'DOCFILE_EOF'
# Contributing

1. Use Node.js 20 or later; logtrim has no dependencies, so there is nothing to install.
2. Run `npm test` and `npm run lint` before opening a pull request.
3. Add an entry to CHANGELOG.md for every user-visible change.
4. When you add or rename an option, update `src/args.js` (USAGE), docs/cli.md and README.md together.
DOCFILE_EOF
cat > 'README.md' <<'DOCFILE_EOF'
# logtrim

Rotate and trim application log files from cron, without a daemon.

## Install

Requires Node.js 20 or later.

    npm install -g logtrim

## Quick start

    logtrim --max-size 50 --out-dir /var/log/archive /var/log/app/*.log

Preview first with `--dry`: it lists each rename, archive and truncate and changes nothing.

By default a file is rotated once it is larger than 10 MB, and logtrim keeps 5 rotated files. Settings live in `.logtrimrc`; see [configuration](docs/configuration.md).

## Documentation

- [Command-line reference](docs/cli.md)
- [Configuration](docs/configuration.md)
- [Running from cron](docs/deployment.md)
- [Troubleshooting](docs/troubleshooting.md)
- [How it works](docs/architecture.md)
- [Examples](examples/README.md)
- [Contributing](CONTRIBUTING.md)
DOCFILE_EOF
cat > 'bin/logtrim.js' <<'DOCFILE_EOF'
#!/usr/bin/env node
'use strict'

const { parseArgs, USAGE } = require('../src/args')
const { loadConfig } = require('../src/config')
const { rotate, needsRotation } = require('../src/rotate')

function main(argv) {
  let opts
  try {
    opts = parseArgs(argv)
  } catch (err) {
    console.error(`logtrim: ${err.message}`)
    return 2
  }
  if (opts.help || opts.files.length === 0) {
    console.log(USAGE)
    return opts.help ? 0 : 2
  }
  const cfg = loadConfig()
  const maxSizeMb = opts.maxSizeMb ?? cfg.maxSizeMb
  const keep = opts.keep ?? cfg.keep
  const log = opts.verbose || opts.dryRun ? m => console.log(m) : () => {}
  let rotated = 0
  for (const file of opts.files) {
    try {
      if (!needsRotation(file, maxSizeMb)) {
        log(`skip ${file}`)
        continue
      }
      rotate(file, { outDir: opts.outDir, keep, compress: cfg.compress, dryRun: opts.dryRun, log })
      rotated++
    } catch (err) {
      console.error(`logtrim: ${file}: ${err.message}`)
      return 1
    }
  }
  if (opts.verbose) console.log(`rotated ${rotated} of ${opts.files.length} file(s)`)
  return 0
}

process.exitCode = main(process.argv.slice(2))
DOCFILE_EOF
cat > 'docs/architecture.md' <<'DOCFILE_EOF'
# How it works

1. `bin/logtrim.js` parses options (`src/args.js`) and loads settings (`src/config.js`).
2. For each file, `needsRotation` compares the file size with the threshold.
3. `rotate` builds a list of actions – delete the oldest copy, shift the others up by one, archive the live file to `.1` (gzipped when `compress` is on), truncate the live file – and then applies them in order. With `--dry` the list is printed and nothing is applied.

Truncating in place, rather than moving the file, keeps the writer's open file handle valid, so the application needs no restart signal.

Settings are resolved in this order: command-line option, then `.logtrimrc`, then the defaults in `src/config.js`.
DOCFILE_EOF
cat > 'docs/cli.md' <<'DOCFILE_EOF'
# Command-line reference

    logtrim [options] <log-file...>

| Option | Meaning | Default |
|---|---|---|
| `--out-dir <dir>` | Write rotated files to `<dir>` | next to the log file |
| `--max-size <mb>` | Rotate when the file is larger than this many megabytes | 10 MB |
| `--keep <n>` | How many rotated files to keep | 5 rotated files |
| `--dry` | List what would happen, change nothing | off |
| `-v`, `--verbose` | Print every action | off |
| `-h`, `--help` | Show help | |

Exit codes: `0` success (including nothing to rotate), `1` a file could not be rotated, `2` usage error.
DOCFILE_EOF
cat > 'docs/configuration.md' <<'DOCFILE_EOF'
# Configuration

logtrim reads an optional JSON file named `.logtrimrc` from its config directory. The directory is `$LOGTRIM_HOME` when that variable is set, otherwise `~/.config/logtrim/`.

Command-line options override the file; the file overrides the built-in defaults.

| Key | Meaning | Default |
|---|---|---|
| `maxSizeMb` | Rotation threshold in megabytes | 10 MB |
| `keep` | Rotated files to keep | 5 rotated files |
| `compress` | Gzip rotated files | `true` |

Example:

    {"maxSizeMb": 100, "keep": 14, "compress": true}
DOCFILE_EOF
cat > 'docs/deployment.md' <<'DOCFILE_EOF'
# Running from cron

logtrim has no daemon; schedule it. A nightly crontab entry:

    LOGTRIM_HOME=/etc/logtrim
    15 2 * * * /usr/local/bin/logtrim --out-dir /var/log/archive /var/log/app/*.log

The archive directory must exist and be writable by the cron user. With the default threshold of 10 MB, a quiet service may go days without a rotation; lower it with `--max-size`.

Check a new schedule once by hand with `--dry`.
DOCFILE_EOF
cat > 'docs/troubleshooting.md' <<'DOCFILE_EOF'
# Troubleshooting

**"cannot read ...: Unexpected token"** – the settings file `.logtrimrc` is not valid JSON. Fix the file or remove it to fall back to the defaults.

**Settings are ignored under cron** – cron runs with a minimal environment, so `LOGTRIM_HOME` is usually unset there and logtrim looks in the cron user's `~/.config/logtrim/`. Set the variable in the crontab.

**Nothing is rotated** – files at or below the threshold (10 MB by default) are skipped. Run with `--dry` to see each decision, or `-v` for a summary.

**Exit code 2** – an option was not recognised; `logtrim --help` lists the current options.
DOCFILE_EOF
cat > 'examples/README.md' <<'DOCFILE_EOF'
# Examples

Rotate an nginx access log into a shared archive and keep a month of copies:

    logtrim --keep 30 --out-dir /srv/archive/nginx /var/log/nginx/access.log

Use a project-specific settings directory:

    LOGTRIM_HOME=./ops/logtrim logtrim -v logs/*.log

Preview a rotation without touching anything:

    logtrim --dry logs/app.log
DOCFILE_EOF
cat > 'package.json' <<'DOCFILE_EOF'
{
  "name": "logtrim",
  "version": "1.4.0",
  "description": "Rotate and trim application log files",
  "bin": { "logtrim": "bin/logtrim.js" },
  "engines": { "node": ">=20" },
  "scripts": {
    "test": "node --test",
    "lint": "node --check bin/logtrim.js && node --check src/args.js && node --check src/config.js && node --check src/rotate.js"
  },
  "license": "MIT"
}
DOCFILE_EOF
cat > 'src/args.js' <<'DOCFILE_EOF'
'use strict'

const USAGE = `Usage: logtrim [options] <log-file...>

Options:
  --out-dir <dir>     write rotated files to <dir> (default: next to the log)
  --max-size <mb>      rotate when a file is larger than <mb> megabytes
  --keep <n>           number of rotated files to keep
  --dry              list what would be rotated, change nothing
  -v, --verbose        print every action
  -h, --help           show this help
`

function parseArgs(argv) {
  const opts = { files: [], outDir: null, maxSizeMb: null, keep: null, dryRun: false, verbose: false, help: false }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--out-dir') opts.outDir = argv[++i]
    else if (a === '--max-size') opts.maxSizeMb = Number(argv[++i])
    else if (a === '--keep') opts.keep = Number.parseInt(argv[++i], 10)
    else if (a === '--dry') opts.dryRun = true
    else if (a === '-v' || a === '--verbose') opts.verbose = true
    else if (a === '-h' || a === '--help') opts.help = true
    else if (a.startsWith('-')) throw new Error(`unknown option: ${a}`)
    else opts.files.push(a)
  }
  if (opts.maxSizeMb !== null && !(opts.maxSizeMb > 0)) throw new Error('--max-size must be a positive number')
  if (opts.keep !== null && !(opts.keep >= 1)) throw new Error('--keep must be at least 1')
  return opts
}

module.exports = { parseArgs, USAGE }
DOCFILE_EOF
cat > 'src/config.js' <<'DOCFILE_EOF'
'use strict'

const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const DEFAULTS = { maxSizeMb: 10, keep: 5, compress: true }
const CONFIG_NAME = '.logtrimrc'

function configDir(env = process.env) {
  return env.LOGTRIM_HOME || path.join(os.homedir(), '.config', 'logtrim')
}

function loadConfig(env = process.env) {
  const file = path.join(configDir(env), CONFIG_NAME)
  let fromFile = {}
  if (fs.existsSync(file)) {
    try {
      fromFile = JSON.parse(fs.readFileSync(file, 'utf8'))
    } catch (err) {
      throw new Error(`cannot read ${file}: ${err.message}`)
    }
  }
  return { ...DEFAULTS, ...fromFile, configFile: file }
}

module.exports = { loadConfig, configDir, DEFAULTS, CONFIG_NAME }
DOCFILE_EOF
cat > 'src/rotate.js' <<'DOCFILE_EOF'
'use strict'

const fs = require('node:fs')
const path = require('node:path')
const zlib = require('node:zlib')

function rotatedName(file, n, compress) {
  return `${file}.${n}${compress ? '.gz' : ''}`
}

function needsRotation(file, maxSizeMb) {
  return fs.statSync(file).size > maxSizeMb * 1024 * 1024
}

function rotate(file, { outDir, keep, compress, dryRun, log }) {
  const dir = outDir || path.dirname(file)
  const base = path.join(dir, path.basename(file))
  const actions = []
  for (let n = keep; n >= 1; n--) {
    const from = rotatedName(base, n, compress)
    if (!fs.existsSync(from)) continue
    if (n === keep) actions.push(['delete', from])
    else actions.push(['rename', from, rotatedName(base, n + 1, compress)])
  }
  actions.push(['archive', file, rotatedName(base, 1, compress)])
  actions.push(['truncate', file])
  for (const act of actions) {
    log(act.join(' '))
    if (dryRun) continue
    if (act[0] === 'delete') fs.unlinkSync(act[1])
    else if (act[0] === 'rename') fs.renameSync(act[1], act[2])
    else if (act[0] === 'archive') {
      const data = fs.readFileSync(act[1])
      fs.writeFileSync(act[2], compress ? zlib.gzipSync(data) : data)
    } else if (act[0] === 'truncate') fs.truncateSync(act[1], 0)
  }
  return actions
}

module.exports = { rotate, needsRotation, rotatedName }
DOCFILE_EOF
cat > 'test/args.test.js' <<'DOCFILE_EOF'
'use strict'

const test = require('node:test')
const assert = require('node:assert')
const { parseArgs } = require('../src/args')

test('reads the output directory', () => {
  assert.strictEqual(parseArgs(['--out-dir', '/var/archive', 'app.log']).outDir, '/var/archive')
})

test('turns on preview mode', () => {
  assert.strictEqual(parseArgs(['--dry', 'app.log']).dryRun, true)
})

test('rejects a zero keep count', () => {
  assert.throws(() => parseArgs(['--keep', '0', 'app.log']))
})
DOCFILE_EOF
chmod +x 'bin/logtrim.js'
git add -A
GIT_AUTHOR_DATE='2026-09-02T10:14:00+02:00' GIT_COMMITTER_DATE='2026-09-02T10:14:00+02:00' git -c commit.gpgsign=false commit -q -m 'feat: logtrim 1.4 with --keep and gzip'
mkdir -p 'docs' 'examples' 'src' 'test'
cat > 'CHANGELOG.md' <<'DOCFILE_EOF'
# Changelog

## 2.0.0

- Breaking: the output directory flag is now `--dest` (was `--out-dir`) and the preview flag is now `--check` (was `--dry`).
- Breaking: the settings file is now `logtrim.config.json`, found through `LOGTRIM_CONFIG_DIR` (was `.logtrimrc` and `LOGTRIM_HOME`).
- The default number of rotated files kept is now 7 (was 5).

## 1.4.0

- Added `--keep` to set how many rotated files to keep.
- Rotated files are gzipped by default (`compress` setting).
DOCFILE_EOF
cat > 'CLAUDE.md' <<'DOCFILE_EOF'
# CLAUDE.md

logtrim is a dependency-free Node.js CLI that rotates log files. Entry point `bin/logtrim.js`; option parsing in `src/args.js`, settings in `src/config.js`, file operations in `src/rotate.js`.

## Commands

- Test: `npm test`
- Lint: `npm run lint`

## Conventions

- No runtime dependencies; use `node:` built-ins only.
- The output directory flag is `--dest`; keep the USAGE text in `src/args.js` and docs/cli.md in step.
- Exit codes: 0 success, 1 a file failed, 2 usage error.
DOCFILE_EOF
cat > 'README.md' <<'DOCFILE_EOF'
# logtrim

Rotate and trim application log files from cron, without a daemon.

## Install

Requires Node.js 20 or later.

    npm install -g logtrim

## Quick start

    logtrim --max-size 50 --dest /var/log/archive /var/log/app/*.log

Preview first with `--check`: it lists each rename, archive and truncate and changes nothing.

By default a file is rotated once it is larger than 10 MB, and logtrim keeps 7 rotated files. Settings live in `logtrim.config.json`; see [configuration](docs/configuration.md).

## Documentation

- [Command-line reference](docs/cli.md)
- [Configuration](docs/configuration.md)
- [Running from cron](docs/deployment.md)
- [Troubleshooting](docs/troubleshooting.md)
- [How it works](docs/architecture.md)
- [Examples](examples/README.md)
- [Contributing](CONTRIBUTING.md)
DOCFILE_EOF
cat > 'docs/architecture.md' <<'DOCFILE_EOF'
# How it works

1. `bin/logtrim.js` parses options (`src/args.js`) and loads settings (`src/config.js`).
2. For each file, `needsRotation` compares the file size with the threshold.
3. `rotate` builds a list of actions – delete the oldest copy, shift the others up by one, archive the live file to `.1` (gzipped when `compress` is on), truncate the live file – and then applies them in order. With `--check` the list is printed and nothing is applied.

Truncating in place, rather than moving the file, keeps the writer's open file handle valid, so the application needs no restart signal.

Settings are resolved in this order: command-line option, then `logtrim.config.json`, then the defaults in `src/config.js`.
DOCFILE_EOF
cat > 'docs/cli.md' <<'DOCFILE_EOF'
# Command-line reference

    logtrim [options] <log-file...>

| Option | Meaning | Default |
|---|---|---|
| `--dest <dir>` | Write rotated files to `<dir>` | next to the log file |
| `--max-size <mb>` | Rotate when the file is larger than this many megabytes | 10 MB |
| `--keep <n>` | How many rotated files to keep | 7 rotated files |
| `--check` | List what would happen, change nothing | off |
| `-v`, `--verbose` | Print every action | off |
| `-h`, `--help` | Show help | |

Exit codes: `0` success (including nothing to rotate), `1` a file could not be rotated, `2` usage error.
DOCFILE_EOF
cat > 'docs/configuration.md' <<'DOCFILE_EOF'
# Configuration

logtrim reads an optional JSON file named `logtrim.config.json` from its config directory. The directory is `$LOGTRIM_CONFIG_DIR` when that variable is set, otherwise `~/.config/logtrim/`.

Command-line options override the file; the file overrides the built-in defaults.

| Key | Meaning | Default |
|---|---|---|
| `maxSizeMb` | Rotation threshold in megabytes | 10 MB |
| `keep` | Rotated files to keep | 7 rotated files |
| `compress` | Gzip rotated files | `true` |

Example:

    {"maxSizeMb": 100, "keep": 14, "compress": true}
DOCFILE_EOF
cat > 'docs/deployment.md' <<'DOCFILE_EOF'
# Running from cron

logtrim has no daemon; schedule it. A nightly crontab entry:

    LOGTRIM_CONFIG_DIR=/etc/logtrim
    15 2 * * * /usr/local/bin/logtrim --dest /var/log/archive /var/log/app/*.log

The archive directory must exist and be writable by the cron user. With the default threshold of 10 MB, a quiet service may go days without a rotation; lower it with `--max-size`.

Check a new schedule once by hand with `--check`.
DOCFILE_EOF
cat > 'docs/troubleshooting.md' <<'DOCFILE_EOF'
# Troubleshooting

**"cannot read ...: Unexpected token"** – the settings file `logtrim.config.json` is not valid JSON. Fix the file or remove it to fall back to the defaults.

**Settings are ignored under cron** – cron runs with a minimal environment, so `LOGTRIM_CONFIG_DIR` is usually unset there and logtrim looks in the cron user's `~/.config/logtrim/`. Set the variable in the crontab.

**Nothing is rotated** – files at or below the threshold (10 MB by default) are skipped. Run with `--check` to see each decision, or `-v` for a summary.

**Exit code 2** – an option was not recognised; `logtrim --help` lists the current options.
DOCFILE_EOF
cat > 'examples/README.md' <<'DOCFILE_EOF'
# Examples

Rotate an nginx access log into a shared archive and keep a month of copies:

    logtrim --keep 30 --dest /srv/archive/nginx /var/log/nginx/access.log

Use a project-specific settings directory:

    LOGTRIM_CONFIG_DIR=./ops/logtrim logtrim -v logs/*.log

Preview a rotation without touching anything:

    logtrim --check logs/app.log
DOCFILE_EOF
cat > 'package.json' <<'DOCFILE_EOF'
{
  "name": "logtrim",
  "version": "2.0.0",
  "description": "Rotate and trim application log files",
  "bin": { "logtrim": "bin/logtrim.js" },
  "engines": { "node": ">=20" },
  "scripts": {
    "test": "node --test",
    "lint": "node --check bin/logtrim.js && node --check src/args.js && node --check src/config.js && node --check src/rotate.js"
  },
  "license": "MIT"
}
DOCFILE_EOF
cat > 'src/args.js' <<'DOCFILE_EOF'
'use strict'

const USAGE = `Usage: logtrim [options] <log-file...>

Options:
  --dest <dir>     write rotated files to <dir> (default: next to the log)
  --max-size <mb>      rotate when a file is larger than <mb> megabytes
  --keep <n>           number of rotated files to keep
  --check              list what would be rotated, change nothing
  -v, --verbose        print every action
  -h, --help           show this help
`

function parseArgs(argv) {
  const opts = { files: [], outDir: null, maxSizeMb: null, keep: null, dryRun: false, verbose: false, help: false }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--dest') opts.outDir = argv[++i]
    else if (a === '--max-size') opts.maxSizeMb = Number(argv[++i])
    else if (a === '--keep') opts.keep = Number.parseInt(argv[++i], 10)
    else if (a === '--check') opts.dryRun = true
    else if (a === '-v' || a === '--verbose') opts.verbose = true
    else if (a === '-h' || a === '--help') opts.help = true
    else if (a.startsWith('-')) throw new Error(`unknown option: ${a}`)
    else opts.files.push(a)
  }
  if (opts.maxSizeMb !== null && !(opts.maxSizeMb > 0)) throw new Error('--max-size must be a positive number')
  if (opts.keep !== null && !(opts.keep >= 1)) throw new Error('--keep must be at least 1')
  return opts
}

module.exports = { parseArgs, USAGE }
DOCFILE_EOF
cat > 'src/config.js' <<'DOCFILE_EOF'
'use strict'

const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const DEFAULTS = { maxSizeMb: 10, keep: 7, compress: true }
const CONFIG_NAME = 'logtrim.config.json'

function configDir(env = process.env) {
  return env.LOGTRIM_CONFIG_DIR || path.join(os.homedir(), '.config', 'logtrim')
}

function loadConfig(env = process.env) {
  const file = path.join(configDir(env), CONFIG_NAME)
  let fromFile = {}
  if (fs.existsSync(file)) {
    try {
      fromFile = JSON.parse(fs.readFileSync(file, 'utf8'))
    } catch (err) {
      throw new Error(`cannot read ${file}: ${err.message}`)
    }
  }
  return { ...DEFAULTS, ...fromFile, configFile: file }
}

module.exports = { loadConfig, configDir, DEFAULTS, CONFIG_NAME }
DOCFILE_EOF
cat > 'test/args.test.js' <<'DOCFILE_EOF'
'use strict'

const test = require('node:test')
const assert = require('node:assert')
const { parseArgs } = require('../src/args')

test('reads the output directory', () => {
  assert.strictEqual(parseArgs(['--dest', '/var/archive', 'app.log']).outDir, '/var/archive')
})

test('turns on preview mode', () => {
  assert.strictEqual(parseArgs(['--check', 'app.log']).dryRun, true)
})

test('rejects a zero keep count', () => {
  assert.throws(() => parseArgs(['--keep', '0', 'app.log']))
})
DOCFILE_EOF
git add -A
GIT_AUTHOR_DATE='2026-11-18T15:40:00+01:00' GIT_COMMITTER_DATE='2026-11-18T15:40:00+01:00' git -c commit.gpgsign=false commit -q -m 'feat!: rename output and preview flags, move settings file, keep 7 copies'
mkdir -p 'docs' 'src'
cat > 'CHANGELOG.md' <<'DOCFILE_EOF'
# Changelog

## 2.0.1

- The default rotation threshold is now 25 MB (was 10 MB), so quiet services rotate less often.

## 2.0.0

- Breaking: the output directory flag is now `--dest` (was `--out-dir`) and the preview flag is now `--check` (was `--dry`).
- Breaking: the settings file is now `logtrim.config.json`, found through `LOGTRIM_CONFIG_DIR` (was `.logtrimrc` and `LOGTRIM_HOME`).
- The default number of rotated files kept is now 7 (was 5).

## 1.4.0

- Added `--keep` to set how many rotated files to keep.
- Rotated files are gzipped by default (`compress` setting).
DOCFILE_EOF
cat > 'README.md' <<'DOCFILE_EOF'
# logtrim

Rotate and trim application log files from cron, without a daemon.

## Install

Requires Node.js 20 or later.

    npm install -g logtrim

## Quick start

    logtrim --max-size 50 --dest /var/log/archive /var/log/app/*.log

Preview first with `--check`: it lists each rename, archive and truncate and changes nothing.

By default a file is rotated once it is larger than 25 MB, and logtrim keeps 7 rotated files. Settings live in `logtrim.config.json`; see [configuration](docs/configuration.md).

## Documentation

- [Command-line reference](docs/cli.md)
- [Configuration](docs/configuration.md)
- [Running from cron](docs/deployment.md)
- [Troubleshooting](docs/troubleshooting.md)
- [How it works](docs/architecture.md)
- [Examples](examples/README.md)
- [Contributing](CONTRIBUTING.md)
DOCFILE_EOF
cat > 'docs/cli.md' <<'DOCFILE_EOF'
# Command-line reference

    logtrim [options] <log-file...>

| Option | Meaning | Default |
|---|---|---|
| `--dest <dir>` | Write rotated files to `<dir>` | next to the log file |
| `--max-size <mb>` | Rotate when the file is larger than this many megabytes | 25 MB |
| `--keep <n>` | How many rotated files to keep | 7 rotated files |
| `--check` | List what would happen, change nothing | off |
| `-v`, `--verbose` | Print every action | off |
| `-h`, `--help` | Show help | |

Exit codes: `0` success (including nothing to rotate), `1` a file could not be rotated, `2` usage error.
DOCFILE_EOF
cat > 'docs/configuration.md' <<'DOCFILE_EOF'
# Configuration

logtrim reads an optional JSON file named `logtrim.config.json` from its config directory. The directory is `$LOGTRIM_CONFIG_DIR` when that variable is set, otherwise `~/.config/logtrim/`.

Command-line options override the file; the file overrides the built-in defaults.

| Key | Meaning | Default |
|---|---|---|
| `maxSizeMb` | Rotation threshold in megabytes | 25 MB |
| `keep` | Rotated files to keep | 7 rotated files |
| `compress` | Gzip rotated files | `true` |

Example:

    {"maxSizeMb": 100, "keep": 14, "compress": true}
DOCFILE_EOF
cat > 'docs/deployment.md' <<'DOCFILE_EOF'
# Running from cron

logtrim has no daemon; schedule it. A nightly crontab entry:

    LOGTRIM_CONFIG_DIR=/etc/logtrim
    15 2 * * * /usr/local/bin/logtrim --dest /var/log/archive /var/log/app/*.log

The archive directory must exist and be writable by the cron user. With the default threshold of 25 MB, a quiet service may go days without a rotation; lower it with `--max-size`.

Check a new schedule once by hand with `--check`.
DOCFILE_EOF
cat > 'docs/troubleshooting.md' <<'DOCFILE_EOF'
# Troubleshooting

**"cannot read ...: Unexpected token"** – the settings file `logtrim.config.json` is not valid JSON. Fix the file or remove it to fall back to the defaults.

**Settings are ignored under cron** – cron runs with a minimal environment, so `LOGTRIM_CONFIG_DIR` is usually unset there and logtrim looks in the cron user's `~/.config/logtrim/`. Set the variable in the crontab.

**Nothing is rotated** – files at or below the threshold (25 MB by default) are skipped. Run with `--check` to see each decision, or `-v` for a summary.

**Exit code 2** – an option was not recognised; `logtrim --help` lists the current options.
DOCFILE_EOF
cat > 'package.json' <<'DOCFILE_EOF'
{
  "name": "logtrim",
  "version": "2.0.1",
  "description": "Rotate and trim application log files",
  "bin": { "logtrim": "bin/logtrim.js" },
  "engines": { "node": ">=20" },
  "scripts": {
    "test": "node --test",
    "lint": "node --check bin/logtrim.js && node --check src/args.js && node --check src/config.js && node --check src/rotate.js"
  },
  "license": "MIT"
}
DOCFILE_EOF
cat > 'src/config.js' <<'DOCFILE_EOF'
'use strict'

const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const DEFAULTS = { maxSizeMb: 25, keep: 7, compress: true }
const CONFIG_NAME = 'logtrim.config.json'

function configDir(env = process.env) {
  return env.LOGTRIM_CONFIG_DIR || path.join(os.homedir(), '.config', 'logtrim')
}

function loadConfig(env = process.env) {
  const file = path.join(configDir(env), CONFIG_NAME)
  let fromFile = {}
  if (fs.existsSync(file)) {
    try {
      fromFile = JSON.parse(fs.readFileSync(file, 'utf8'))
    } catch (err) {
      throw new Error(`cannot read ${file}: ${err.message}`)
    }
  }
  return { ...DEFAULTS, ...fromFile, configFile: file }
}

module.exports = { loadConfig, configDir, DEFAULTS, CONFIG_NAME }
DOCFILE_EOF
git add -A
GIT_AUTHOR_DATE='2026-12-05T09:05:00+01:00' GIT_COMMITTER_DATE='2026-12-05T09:05:00+01:00' git -c commit.gpgsign=false commit -q -m 'fix: raise default rotation threshold to 25 MB'
