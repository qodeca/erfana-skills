#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
mkdir -p 'src' 'test' 'data'
cat > 'package.json' <<'EOF_FILE'
{
  "name": "shop-catalog",
  "version": "0.1.0",
  "private": true,
  "scripts": { "test": "node --test" }
}
EOF_FILE
cat > 'src/paginate.js' <<'EOF_FILE'
'use strict'

function paginate(items, page, size) {
  if (!Number.isInteger(page) || page < 1) throw new RangeError('page must be an integer >= 1')
  const start = (page - 1) * size
  return items.slice(start, start + size)
}

module.exports = { paginate }
EOF_FILE
cat > 'src/catalog.js' <<'EOF_FILE'
'use strict'

const { paginate } = require('./paginate')

function listProducts(products, query = {}) {
  const page = query.page === undefined ? 1 : Number(query.page)
  const size = Math.min(Math.max(Number.parseInt(query.size, 10) || 10, 1), 50)
  const visible = products.filter(p => !p.archived)
  return paginate(visible, page, size)
}

module.exports = { listProducts }
EOF_FILE
cat > 'test/paginate.test.js' <<'EOF_FILE'
'use strict'
const test = require('node:test')
const assert = require('node:assert')
const { paginate } = require('../src/paginate')

const items = Array.from({ length: 25 }, (_, i) => ({ id: i + 1 }))

test('page 1 starts with the first item', () => {
  assert.strictEqual(paginate(items, 1, 10)[0].id, 1)
})

test('the last page holds the remaining items', () => {
  assert.deepStrictEqual(paginate(items, 3, 10).map(i => i.id), [21, 22, 23, 24, 25])
})

test('page 0 is rejected', () => {
  assert.throws(() => paginate(items, 0, 10), RangeError)
})
EOF_FILE
cat > 'data/products.json' <<'EOF_FILE'
[
  { "id": 1, "name": "Oak desk", "price": 349 },
  { "id": 2, "name": "Desk mat", "price": 25 },
  { "id": 3, "name": "Monitor arm", "price": 89 },
  { "id": 4, "name": "Cable tray", "price": 19 },
  { "id": 5, "name": "Footrest", "price": 39 },
  { "id": 6, "name": "Task chair", "price": 289 },
  { "id": 7, "name": "Pen pot", "price": 9 },
  { "id": 8, "name": "Drawer unit", "price": 149 },
  { "id": 9, "name": "Laptop stand", "price": 45 },
  { "id": 10, "name": "Desk lamp", "price": 59 },
  { "id": 11, "name": "Whiteboard", "price": 79 },
  { "id": 12, "name": "Shelf", "price": 99 },
  { "id": 13, "name": "Coat hook", "price": 12, "archived": true },
  { "id": 14, "name": "Plant pot", "price": 22 },
  { "id": 15, "name": "Bookend", "price": 15 }
]
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-09-02T09:14:00Z' GIT_COMMITTER_DATE='2026-09-02T09:14:00Z' git -c user.name='Ola Nowak' -c user.email='ola.nowak@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'feat: product listing with pagination'
mkdir -p 'src'
cat > 'src/catalog.js' <<'EOF_FILE'
'use strict'

const { paginate } = require('./paginate')

const SORTS = {
  price: (a, b) => a.price - b.price || a.id - b.id,
  id: (a, b) => a.id - b.id,
}

function listProducts(products, query = {}) {
  const page = query.page === undefined ? 1 : Number(query.page)
  const size = Math.min(Math.max(Number.parseInt(query.size, 10) || 10, 1), 50)
  const sort = SORTS[query.sort] || SORTS.id
  const visible = products.filter(p => !p.archived).sort(sort)
  return paginate(visible, page, size)
}

module.exports = { listProducts }
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-09-10T14:02:00Z' GIT_COMMITTER_DATE='2026-09-10T14:02:00Z' git -c user.name='Tom Reyes' -c user.email='tom.reyes@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'feat: sort products by price'
mkdir -p 'src'
cat > 'src/paginate.js' <<'EOF_FILE'
'use strict'

function bounds(page, size) {
  const start = (page - 1) * size
  return { start, end: start + size - 1 }
}

function paginate(items, page, size) {
  if (!Number.isInteger(page) || page < 1) throw new RangeError('page must be an integer >= 1')
  const { start, end } = bounds(page, size)
  return items.slice(start, end)
}

module.exports = { paginate, bounds }
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-09-18T11:40:00Z' GIT_COMMITTER_DATE='2026-09-18T11:40:00Z' git -c user.name='Priya Shah' -c user.email='priya.shah@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'refactor: compute page bounds once'
cat > 'README.md' <<'EOF_FILE'
# shop-catalog

Product listing for the web shop.

`listProducts(products, { page, size, sort })` returns one page of products that are not archived.

- Pages are numbered from 1. A page below 1 throws a `RangeError` on purpose, so a client bug shows up at once instead of silently showing the first page.
- `size` defaults to 10 and is capped at 50.
- `sort` is `id` (default) or `price`.

Sample data: `data/products.json`. Tests: `node --test`.
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-09-25T16:20:00Z' GIT_COMMITTER_DATE='2026-09-25T16:20:00Z' git -c user.name='Tom Reyes' -c user.email='tom.reyes@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'docs: usage notes for the listing'
mkdir -p 'src'
cat > 'src/paginate.js' <<'EOF_FILE'
'use strict'

function bounds(page, size) {
  const start = (page - 1) * size
  return { start, end: start + size }
}

function paginate(items, page, size) {
  if (!Number.isInteger(page) || page < 1) throw new RangeError('page must be an integer >= 1')
  const { start, end } = bounds(page, size)
  return items.slice(start, end)
}

module.exports = { paginate, bounds }
EOF_FILE
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-09-25T17:20:00Z' GIT_COMMITTER_DATE='2026-09-25T17:20:00Z' git -c user.name='Ola Nowak' -c user.email='ola.nowak@example.invalid' -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'fix: page end is exclusive in slice'
