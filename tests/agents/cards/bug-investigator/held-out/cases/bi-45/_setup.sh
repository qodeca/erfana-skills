#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
mkdir -p 'src' 'test'
cat > 'package.json' <<'EOF_FILE'
{
  "name": "sales-report",
  "version": "0.3.0",
  "private": true,
  "scripts": { "test": "node --test" }
}
EOF_FILE
cat > 'src/report.js' <<'EOF_FILE'
'use strict'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

// The report covers the previous full calendar month: run on 1 March, it
// reports February. Month numbers are 1-12.
function previousMonth(today) {
  const d = new Date(today.getFullYear(), today.getMonth() - 1, 1)
  return { year: d.getFullYear(), month: d.getMonth() + 1 }
}

function title(year, month) {
  const d = new Date(year, month - 1, 1)
  return 'Sales report - ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear()
}

module.exports = { previousMonth, title, MONTHS }
EOF_FILE
cat > 'test/report.test.js' <<'EOF_FILE'
'use strict'
const test = require('node:test')
const assert = require('node:assert')
const { previousMonth } = require('../src/report')

test('run on 1 March, the report covers February', () => {
  assert.deepStrictEqual(previousMonth(new Date(2026, 2, 1)), { year: 2026, month: 2 })
})

test('run in January, the report covers December of the year before', () => {
  assert.deepStrictEqual(previousMonth(new Date(2026, 0, 15)), { year: 2025, month: 12 })
})
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-11-03T08:00:00Z' GIT_COMMITTER_DATE='2026-11-03T08:00:00Z' git -c user.name='Priya Shah' -c user.email='priya.shah@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'feat: monthly sales report for the previous month'
mkdir -p 'src' 'bin'
cat > 'src/report.js' <<'EOF_FILE'
'use strict'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

// The report covers the previous full calendar month: run on 1 March, it
// reports February. Month numbers are 1-12.
function previousMonth(today) {
  const d = new Date(today.getFullYear(), today.getMonth() - 1, 1)
  return { year: d.getFullYear(), month: d.getMonth() + 1 }
}

function title(year, month) {
  const d = new Date(year, month, 1)
  return 'Sales report - ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear()
}

module.exports = { previousMonth, title, MONTHS }
EOF_FILE
cat > 'bin/report.js' <<'EOF_FILE'
#!/usr/bin/env node
'use strict'
const { previousMonth, title } = require('../src/report')

// Usage: node bin/report.js [YYYY-MM]   (default: the previous full month)
const arg = process.argv[2]
const period = arg ? { year: Number(arg.slice(0, 4)), month: Number(arg.slice(5, 7)) } : previousMonth(new Date())
if (!Number.isInteger(period.year) || !(period.month >= 1 && period.month <= 12)) {
  console.error('usage: node bin/report.js [YYYY-MM]')
  process.exit(2)
}
console.log(title(period.year, period.month))
EOF_FILE
chmod +x 'bin/report.js'
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-11-11T10:25:00Z' GIT_COMMITTER_DATE='2026-11-11T10:25:00Z' git -c user.name='Tom Reyes' -c user.email='tom.reyes@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'feat: choose the report month on the command line'
cat > 'package.json' <<'EOF_FILE'
{
  "name": "sales-report",
  "version": "0.4.0",
  "private": true,
  "scripts": { "test": "node --test" }
}
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-11-18T14:15:00Z' GIT_COMMITTER_DATE='2026-11-18T14:15:00Z' git -c user.name='Ola Nowak' -c user.email='ola.nowak@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'chore: bump version to 0.4.0'
mkdir -p 'src'
cat > 'src/report.js' <<'EOF_FILE'
'use strict'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

// The report covers the previous full calendar month: run on 1 March, it
// reports February. Month numbers are 1-12.
function previousMonth(today) {
  const d = new Date(today.getFullYear(), today.getMonth() - 1, 1)
  return { year: d.getFullYear(), month: d.getMonth() + 1 }
}

function title(year, month) {
  const d = new Date(year, month - 1, 1)
  return 'Sales report - ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear()
}

module.exports = { previousMonth, title, MONTHS }
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-11-18T17:15:00Z' GIT_COMMITTER_DATE='2026-11-18T17:15:00Z' git -c user.name='Tom Reyes' -c user.email='tom.reyes@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'fix: report titles use 1-12 months'
