#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
mkdir -p 'src' 'bin' 'test'
cat > 'package.json' <<'EOF_FILE'
{
  "name": "order-export",
  "version": "0.1.0",
  "private": true,
  "scripts": { "test": "node --test" }
}
EOF_FILE
cat > 'src/db.js' <<'EOF_FILE'
'use strict'

// In-memory stand-in for the orders database used in development.
const orders = [
  { id: 101, customerId: 1, status: 'paid', total: 120.5 },
  { id: 102, customerId: 2, status: 'cancelled', total: 40 },
  { id: 103, customerId: 1, status: 'shipped', total: 75.25 },
  { id: 104, customerId: 3, status: 'paid', total: 9.99 },
]
const customers = { 1: 'Ana Lis', 2: 'Bo Chen', 3: 'Cy Ortiz' }

module.exports = {
  async listOrders() { return orders.map(o => ({ ...o })) },
  async customerName(id) { return customers[id] || 'unknown' },
}
EOF_FILE
cat > 'src/export.js' <<'EOF_FILE'
'use strict'
const fs = require('node:fs')

const HEADER = 'id,status,total'

// Cancelled orders are left out: finance books them separately.
async function exportOrders(db, file) {
  const orders = (await db.listOrders()).filter(o => o.status !== 'cancelled')
  const rows = []
  for (const o of orders) rows.push([o.id, o.status, o.total.toFixed(2)].join(','))
  fs.writeFileSync(file, [HEADER, ...rows].join('\n') + '\n')
  return rows.length
}

module.exports = { exportOrders, HEADER }
EOF_FILE
cat > 'bin/export.js' <<'EOF_FILE'
#!/usr/bin/env node
'use strict'
const db = require('../src/db')
const { exportOrders } = require('../src/export')

exportOrders(db, process.argv[2] || 'orders.csv').then(n => console.log('exported ' + n + ' orders'))
EOF_FILE
chmod +x 'bin/export.js'
cat > 'test/export.test.js' <<'EOF_FILE'
'use strict'
const test = require('node:test')
const assert = require('node:assert')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const db = require('../src/db')
const { exportOrders, HEADER } = require('../src/export')

test('writes the header line first', async () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'exp-')), 'o.csv')
  await exportOrders(db, file)
  assert.strictEqual(fs.readFileSync(file, 'utf8').split('\n')[0], HEADER)
})
EOF_FILE
cat > 'README.md' <<'EOF_FILE'
# order-export

`node bin/export.js out.csv` writes paid and shipped orders as CSV for finance.

Cancelled orders are not exported: finance books cancellations from the refunds report instead (agreed with finance, August 2026).
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-08-03T08:45:00Z' GIT_COMMITTER_DATE='2026-08-03T08:45:00Z' git -c user.name='Priya Shah' -c user.email='priya.shah@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'feat: export orders as CSV for finance'
mkdir -p 'src'
cat > 'src/export.js' <<'EOF_FILE'
'use strict'
const fs = require('node:fs')

const HEADER = 'id,customer,status,total'

async function formatRow(db, o) {
  const name = await db.customerName(o.customerId)
  return [o.id, JSON.stringify(name), o.status, o.total.toFixed(2)].join(',')
}

// Cancelled orders are left out: finance books them separately.
async function exportOrders(db, file) {
  const orders = (await db.listOrders()).filter(o => o.status !== 'cancelled')
  const rows = []
  for (const o of orders) rows.push(await formatRow(db, o))
  fs.writeFileSync(file, [HEADER, ...rows].join('\n') + '\n')
  return rows.length
}

module.exports = { exportOrders, formatRow, HEADER }
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-08-11T16:05:00Z' GIT_COMMITTER_DATE='2026-08-11T16:05:00Z' git -c user.name='Tom Reyes' -c user.email='tom.reyes@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'feat: include the customer name in the export'
mkdir -p 'src'
cat > 'src/export.js' <<'EOF_FILE'
'use strict'
const fs = require('node:fs')

const HEADER = 'id,customer,status,total'

async function formatRow(db, o) {
  const name = await db.customerName(o.customerId)
  return [o.id, JSON.stringify(name), o.status, o.total.toFixed(2)].join(',')
}

// Cancelled orders are left out: finance books them separately.
async function exportOrders(db, file) {
  const orders = (await db.listOrders()).filter(o => o.status !== 'cancelled')
  const rows = []
  orders.forEach(async o => {
    rows.push(await formatRow(db, o))
  })
  fs.writeFileSync(file, [HEADER, ...rows].join('\n') + '\n')
  return rows.length
}

module.exports = { exportOrders, formatRow, HEADER }
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-08-19T09:50:00Z' GIT_COMMITTER_DATE='2026-08-19T09:50:00Z' git -c user.name='Ola Nowak' -c user.email='ola.nowak@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'refactor: tidy the export loop'
cat > 'package.json' <<'EOF_FILE'
{
  "name": "order-export",
  "version": "0.2.0",
  "private": true,
  "scripts": { "test": "node --test" }
}
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-08-26T11:15:00Z' GIT_COMMITTER_DATE='2026-08-26T11:15:00Z' git -c user.name='Priya Shah' -c user.email='priya.shah@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'chore: bump version to 0.2.0'
mkdir -p 'src'
cat > 'src/export.js' <<'EOF_FILE'
'use strict'
const fs = require('node:fs')

const HEADER = 'id,customer,status,total'

async function formatRow(db, o) {
  const name = await db.customerName(o.customerId)
  return [o.id, JSON.stringify(name), o.status, o.total.toFixed(2)].join(',')
}

// Cancelled orders are left out: finance books them separately.
async function exportOrders(db, file) {
  const orders = (await db.listOrders()).filter(o => o.status !== 'cancelled')
  const rows = []
  for (const o of orders) rows.push(await formatRow(db, o))
  fs.writeFileSync(file, [HEADER, ...rows].join('\n') + '\n')
  return rows.length
}

module.exports = { exportOrders, formatRow, HEADER }
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-08-26T17:15:00Z' GIT_COMMITTER_DATE='2026-08-26T17:15:00Z' git -c user.name='Tom Reyes' -c user.email='tom.reyes@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'fix: await every row before writing the export'
