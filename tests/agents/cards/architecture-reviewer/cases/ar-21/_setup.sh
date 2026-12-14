#!/usr/bin/env bash
set -euo pipefail
node - <<'EOF'
const C = {"pkg":"storefront-api","version":"2.4.0","title":"Storefront API","blurb":"The back end of the online shop: catalog, carts, orders, payments and after-sales.","seed":11,"modules":["accounts","addresses","brands","campaigns","catalog","checkout","coupons","customers","deliveries","discounts","gifts","inventory","invoices","loyalty","notifications","orders","payments","prices","products","refunds","returns","reviews","shipments","suppliers","taxes","vouchers","warehouses","wishlists"],"money":["invoices","payments","prices","refunds","taxes","vouchers"],"libs":{"catalog":"format","reviews":"format","warehouses":"format","shipments":"format","invoices":"totals","payments":"totals","prices":"totals","refunds":"totals","taxes":"totals","vouchers":"totals"},"legacy":{"from":"invoices","to":"orders"},"tested":["orders","vouchers","checkout"],"sharedModule":{"file":"audit","mod":"customers","defect":false},"ownRounding":{"mod":"vouchers","file":"lib","style":"round","defect":false},"variants":[{"mod":"warehouses","file":"service","kind":"layerRepo","defect":false},{"mod":"checkout","file":"service","kind":"internalRepo","target":"payments","defect":false}]}
const fs = require('fs')
const path = require('path')

const cap = s => s[0].toUpperCase() + s.slice(1)
const write = (p, s) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s.replace(/\n{3,}/g, '\n\n')) }

const mods = [...C.modules].sort()
const STATUS_SETS = [
  ['draft', 'active', 'closed'],
  ['pending', 'confirmed', 'cancelled'],
  ['open', 'in_progress', 'done'],
  ['new', 'approved', 'rejected', 'archived'],
]

let seed = C.seed
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648 }

// dependencies: each module may use up to two modules that sort before it
const deps = {}
mods.forEach((m, i) => {
  deps[m] = []
  if (i === 0) return
  const n = rnd() < 0.35 ? 0 : rnd() < 0.6 ? 1 : 2
  for (let k = 0; k < n; k++) {
    const d = mods[Math.floor(rnd() * i)]
    if (!deps[m].includes(d)) deps[m].push(d)
  }
})
for (const [a, b] of C.extraDeps || []) if (!deps[a].includes(b)) deps[a].push(b)
for (const [a, b] of C.dropDeps || []) deps[a] = deps[a].filter(x => x !== b)

const money = new Set(C.money)
const libs = Object.assign({}, C.libs) // module -> lib file name

// per-file injections from defects/variants: {mod, file:'service'|'lib', kind, defect:bool, ...}
const inj = { service: {}, lib: {} }
for (const v of C.variants || []) (inj[v.file][v.mod] ||= []).push(v)

function variantCode(v, file) {
  const up = file === 'lib' ? '../../../' : '../../'
  const sib = file === 'lib' ? '../../' : '../'
  const own = file === 'lib' ? '../' : './'
  const E = cap(v.mod)
  const T = v.target ? cap(v.target) : ''
  switch (v.kind) {
    case 'layerRepo': return v.defect
      ? { req: [`const { create${E}Repo } = require('${own}repo')`], fn: `async function stats() {\n    const direct = create${E}Repo()\n    return { total: await direct.count() }\n  }`, name: 'stats' }
      : { req: [], fn: `async function stats() {\n    return { total: await repo.count() }\n  }`, name: 'stats' }
    case 'layerHttp': return v.defect
      ? { req: [`const { HttpError } = require('${up}shared/http')`], fn: `async function close(id) {\n    const item = await get(id)\n    if (item.status === '${v.closed}') throw new HttpError(409, '${v.mod} item is already ${v.closed}')\n    return repo.update(id, { status: '${v.closed}' })\n  }`, name: 'close' }
      : { req: [`const { ConflictError } = require('${up}shared/errors')`], fn: `async function close(id) {\n    const item = await get(id)\n    if (item.status === '${v.closed}') throw new ConflictError('${v.mod} item is already ${v.closed}')\n    return repo.update(id, { status: '${v.closed}' })\n  }`, name: 'close' }
    case 'layerDb': return v.defect
      ? { req: [`const db = require('${up}shared/db')`], fn: `async function dueWithin(days, now = new Date()) {\n  const limit = new Date(now.getTime() + days * 86400000).toISOString()\n  const rows = await db.all('SELECT id, due_at FROM ${v.mod} WHERE due_at <= ? ORDER BY due_at', [limit])\n  return rows.map(r => ({ id: r.id, dueAt: r.due_at }))\n}`, name: 'dueWithin', lib: true }
      : { req: [], fn: `function dueWithin(rows, days, now = new Date()) {\n  const limit = now.getTime() + days * 86400000\n  return rows\n    .filter(r => new Date(r.due_at).getTime() <= limit)\n    .map(r => ({ id: r.id, dueAt: r.due_at }))\n}`, name: 'dueWithin', lib: true }
    case 'internalRepo': return v.defect
      ? { req: [`const { create${T}Repo } = require('${sib}${v.target}/repo')`], fn: `async function ${v.target}Snapshot(id) {\n    const row = await create${T}Repo().findById(id)\n    return row ? { id: row.id, name: row.name } : null\n  }`, name: `${v.target}Snapshot` }
      : { req: [`const ${v.target}Module = require('${sib}${v.target}')`], fn: `async function ${v.target}Snapshot(id) {\n    const item = await ${v.target}Module.service.get(id)\n    return { id: item.id, name: item.name }\n  }`, name: `${v.target}Snapshot` }
    case 'internalModel': return v.defect
      ? { req: [`const { validate${T} } = require('${sib}${v.target}/model')`], fn: `function check${T}(input) {\n  const problems = validate${T}(input)\n  return { ok: problems.length === 0, problems }\n}`, name: `check${T}`, lib: true }
      : { req: [`const { validate: validate${T} } = require('${sib}${v.target}')`], fn: `function check${T}(input) {\n  const problems = validate${T}(input)\n  return { ok: problems.length === 0, problems }\n}`, name: `check${T}`, lib: true }
  }
}

function modelFile(m, i) {
  const E = cap(m)
  const st = STATUS_SETS[i % STATUS_SETS.length]
  return `'use strict'

const STATUSES = ${JSON.stringify(st).replace(/"/g, "'").replace(/,/g, ', ')}
${money.has(m) ? "const CURRENCIES = ['EUR', 'USD', 'GBP', 'PLN']\n" : ''}
function validate${E}(input) {
  const errors = []
  if (!input || typeof input.name !== 'string' || input.name.trim() === '') errors.push('name is required')
  if (input && input.status && !STATUSES.includes(input.status)) errors.push('unknown status')
${money.has(m) ? "  if (input && !CURRENCIES.includes(input.currency)) errors.push('unsupported currency')\n  if (input && !(Number.isFinite(input.amount) && input.amount >= 0)) errors.push('amount must be zero or more')\n" : ''}  return errors
}

function to${E}(row) {
  return {
    id: row.id,
    name: row.name,
    status: row.status || '${st[0]}',
${money.has(m) ? '    amount: row.amount,\n    currency: row.currency,\n' : ''}    refs: row.refs || {},
  }
}

module.exports = { STATUSES, validate${E}, to${E} }
`
}

function libFile(m) {
  const name = libs[m]
  const vs = (inj.lib[m] || []).map(v => variantCode(v, 'lib'))
  const reqs = []
  const fns = []
  const names = []
  if (money.has(m) && name === 'totals') {
    const own = C.ownRounding && C.ownRounding.mod === m && C.ownRounding.file === 'lib'
    if (!own || !C.ownRounding.defect) reqs.push("const { roundMoney } = require('../../../shared/money')")
    const tail = own && C.ownRounding.defect
      ? (C.ownRounding.style === 'toFixed' ? 'Number(total.toFixed(2))' : 'Math.round(total * 100) / 100')
      : 'roundMoney(total)'
    fns.push(`function sumAmounts(rows, taxRate = 0) {
  let total = 0
  for (const row of rows) {
    if (!row) continue
    total += row.amount * (1 + taxRate)
  }
  return ${tail}
}`)
    names.push('sumAmounts')
  } else {
    fns.push(`function label(item) {
  const status = item.status.replace(/_/g, ' ')
  return \`\${item.name} (\${status})\`
}`)
    names.push('label')
  }
  for (const v of vs) { reqs.push(...v.req); fns.push(v.fn); names.push(v.name) }
  return `'use strict'

${reqs.join('\n')}

${fns.join('\n\n')}

module.exports = { ${names.join(', ')} }
`
}

function serviceFile(m) {
  const E = cap(m)
  const lines = ["'use strict'", '', `const { validate${E}, to${E} } = require('./model')`, "const { NotFoundError, ValidationError } = require('../../shared/errors')"]
  const own = C.ownRounding && C.ownRounding.mod === m && C.ownRounding.file === 'service'
  const libName = libs[m]
  const libExports = []
  if (libName) {
    if (money.has(m) && libName === 'totals') libExports.push('sumAmounts'); else libExports.push('label')
    for (const v of inj.lib[m] || []) libExports.push(variantCode(v, 'lib').name)
    lines.push(`const { ${libExports.join(', ')} } = require('./lib/${libName}')`)
  }
  if (money.has(m) && !libName && !(own && C.ownRounding.defect)) lines.push("const { roundMoney } = require('../../shared/money')")
  const vs = (inj.service[m] || []).map(v => variantCode(v, 'service')).map(v => ({ ...v, fn: '  ' + v.fn }))
  for (const v of vs) lines.push(...v.req)
  for (const d of deps[m]) lines.push(`const ${d} = require('../${d}')`)
  const fns = []
  fns.push(`  async function get(id) {
    const row = await repo.findById(id)
    if (!row) throw new NotFoundError('${m}', id)
    return to${E}(row)
  }`)
  fns.push(`  async function create(input) {
    const errors = validate${E}(input)
    if (errors.length > 0) throw new ValidationError(errors)
    return to${E}(await repo.insert(input))
  }`)
  fns.push(`  async function list({ page = 1, pageSize = 20 } = {}) {
    const total = await repo.count()
    const rows = await repo.list(pageSize, (page - 1) * pageSize)
    return { items: rows.map(to${E}), page, pages: Math.max(1, Math.ceil(total / pageSize)) }
  }`)
  const names = ['get', 'create', 'list']
  for (const d of deps[m]) {
    fns.push(`  async function getWith${cap(d)}(id) {
    const item = await get(id)
    const related = item.refs.${d} ? await ${d}.service.get(item.refs.${d}) : null
    return { ...item, ${d}: related }
  }`)
    names.push(`getWith${cap(d)}`)
  }
  if (money.has(m)) {
    let body
    if (libName === 'totals') body = 'return sumAmounts(rows, taxRate)'
    else if (own && C.ownRounding.defect) body = `const total = rows.reduce((sum, row) => sum + (row ? row.amount * (1 + taxRate) : 0), 0)\n    return ${C.ownRounding.style === 'toFixed' ? 'Number(total.toFixed(2))' : 'Math.round(total * 100) / 100'}`
    else body = 'return roundMoney(rows.reduce((sum, row) => sum + (row ? row.amount * (1 + taxRate) : 0), 0))'
    fns.push(`  async function totalFor(ids, taxRate = 0) {
    const rows = await Promise.all(ids.map(id => repo.findById(id)))
    ${body}
  }`)
    names.push('totalFor')
  } else if (libName) {
    fns.push(`  async function describe(id) {
    return label(await get(id))
  }`)
    names.push('describe')
  }
  for (const v of vs) { fns.push(v.fn); names.push(v.name) }
  for (const v of inj.lib[m] || []) {
    const T = v.target ? cap(v.target) : ''
    if (v.kind === 'layerDb') {
      fns.push(v.defect ? `  async function due(days) {\n    return dueWithin(days)\n  }` : `  async function due(days) {\n    const rows = await repo.list(await repo.count(), 0)\n    return dueWithin(rows, days)\n  }`)
      names.push('due')
    } else {
      fns.push(`  async function check${T}Input(input) {\n    return check${T}(input)\n  }`)
      names.push(`check${T}Input`)
    }
  }
  return `${lines.join('\n')}

function create${E}Service({ repo }) {
${fns.join('\n\n')}

  return { ${names.join(', ')} }
}

module.exports = { create${E}Service }
`
}

function repoFile(m) {
  const E = cap(m)
  const cols = money.has(m) ? "name: input.name, status: input.status, amount: input.amount, currency: input.currency" : 'name: input.name, status: input.status'
  return `'use strict'

const db = require('../../shared/db')

function create${E}Repo() {
  return {
    findById: id => db.one('SELECT * FROM ${m} WHERE id = ?', [id]),
    list: (limit, offset) => db.all('SELECT * FROM ${m} ORDER BY id LIMIT ? OFFSET ?', [limit, offset]),
    count: async () => (await db.one('SELECT COUNT(*) AS n FROM ${m}', [])).n,
    insert: input => db.insert('${m}', { ${cols} }),
    update: (id, fields) => db.update('${m}', id, fields),
  }
}

module.exports = { create${E}Repo }
`
}

function routesFile(m) {
  const E = cap(m)
  return `'use strict'

const { sendJson, readJson } = require('../../shared/http')

function register${E}Routes(router, service) {
  router.get('/${m}', async (req, res) => sendJson(res, 200, await service.list(req.query)))
  router.get('/${m}/:id', async (req, res) => sendJson(res, 200, await service.get(req.params.id)))
  router.post('/${m}', async (req, res) => sendJson(res, 201, await service.create(await readJson(req))))
}

module.exports = { register${E}Routes }
`
}

function indexFile(m) {
  const E = cap(m)
  const legacy = C.legacy && C.legacy.from === m
  return `'use strict'

const { create${E}Repo } = require('./repo')
const { create${E}Service } = require('./service')
const { register${E}Routes } = require('./routes')
const { validate${E} } = require('./model')
${legacy ? `const { exportRows } = require('./legacy-export')\n` : ''}
const repo = create${E}Repo()
const service = create${E}Service({ repo })

module.exports = {
  service,
  validate: validate${E},
  registerRoutes: router => register${E}Routes(router, service),
${legacy ? '  exportRows,\n' : ''}}
`
}

function legacyFile() {
  const { from, to } = C.legacy
  const T = cap(to)
  return `'use strict'

const { create${T}Repo } = require('../${to}/repo')

// Nightly CSV export consumed by the old reporting server.
async function exportRows(ids) {
  const repo = create${T}Repo()
  const lines = ['id,name,status']
  for (const id of ids) {
    const row = await repo.findById(id)
    if (row) lines.push([row.id, row.name, row.status].join(','))
  }
  return lines.join('\\n')
}

module.exports = { exportRows }
`
}

// ---- write modules
mods.forEach((m, i) => {
  const base = `src/modules/${m}`
  write(`${base}/model.js`, modelFile(m, i))
  write(`${base}/service.js`, serviceFile(m))
  write(`${base}/repo.js`, repoFile(m))
  write(`${base}/routes.js`, routesFile(m))
  write(`${base}/index.js`, indexFile(m))
  if (libs[m]) write(`${base}/lib/${libs[m]}.js`, libFile(m))
  if (C.legacy && C.legacy.from === m) write(`${base}/legacy-export.js`, legacyFile())
})

// ---- shared
write('src/shared/money.js', `'use strict'

// Amounts are rounded half away from zero to two decimals.
function roundMoney(value) {
  const sign = value < 0 ? -1 : 1
  return (sign * Math.round(Math.abs(value) * 100 + 1e-9)) / 100
}

function formatMoney(value, currency) {
  return \`\${roundMoney(value).toFixed(2)} \${currency}\`
}

module.exports = { roundMoney, formatMoney }
`)
write('src/shared/errors.js', `'use strict'

class NotFoundError extends Error {
  constructor(kind, id) {
    super(\`\${kind} \${id} not found\`)
    this.status = 404
  }
}

class ValidationError extends Error {
  constructor(problems) {
    super(problems.join('; '))
    this.status = 400
    this.problems = problems
  }
}

class ConflictError extends Error {
  constructor(message) {
    super(message)
    this.status = 409
  }
}

module.exports = { NotFoundError, ValidationError, ConflictError }
`)
write('src/shared/db.js', `'use strict'

let driver = null

function use(d) {
  driver = d
}

function need() {
  if (!driver) throw new Error('database driver not configured')
  return driver
}

module.exports = {
  use,
  one: (sql, params) => need().get(sql, params),
  all: (sql, params) => need().all(sql, params),
  insert: (table, fields) => need().insert(table, fields),
  update: (table, id, fields) => need().update(table, id, fields),
}
`)
write('src/shared/http.js', `'use strict'

class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

function sendJson(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json' })
  res.end(JSON.stringify(body))
}

async function readJson(req) {
  let raw = ''
  for await (const chunk of req) raw += chunk
  return raw ? JSON.parse(raw) : {}
}

module.exports = { HttpError, sendJson, readJson }
`)
write('src/shared/logger.js', `'use strict'

function log(level, message, fields = {}) {
  process.stdout.write(JSON.stringify({ level, message, ...fields, at: new Date().toISOString() }) + '\\n')
}

module.exports = {
  info: (m, f) => log('info', m, f),
  warn: (m, f) => log('warn', m, f),
  error: (m, f) => log('error', m, f),
}
`)
const sm = C.sharedModule // {file, mod, defect}
write(`src/shared/${sm ? sm.file : 'audit'}.js`, sm && sm.defect ? `'use strict'

const logger = require('./logger')
const ${sm.mod} = require('../modules/${sm.mod}')

async function record(action, actorId, details = {}) {
  const actor = await ${sm.mod}.service.get(actorId)
  logger.info(action, { actor: actor.name, ...details })
}

module.exports = { record }
` : `'use strict'

const logger = require('./logger')

let lookupActor = async id => ({ name: String(id) })

function setActorLookup(fn) {
  lookupActor = fn
}

async function record(action, actorId, details = {}) {
  const actor = await lookupActor(actorId)
  logger.info(action, { actor: actor.name, ...details })
}

module.exports = { record, setActorLookup }
`)

// ---- app and server
const smName = sm ? sm.file : 'audit'
write('src/app.js', `'use strict'

const ${smName} = require('./shared/${smName}')
${mods.map(m => `const ${m} = require('./modules/${m}')`).join('\n')}

function buildApp(router) {
${mods.map(m => `  ${m}.registerRoutes(router)`).join('\n')}
${sm.defect ? '' : `  ${smName}.setActorLookup(id => ${sm.mod}.service.get(id))\n`}  return router
}

module.exports = { buildApp }
`)
write('src/server.js', `'use strict'

const http = require('http')
const db = require('./shared/db')
const { createRouter } = require('./router')
const { buildApp } = require('./app')
const logger = require('./shared/logger')

function start({ port = Number(process.env.PORT) || 3000, driver } = {}) {
  db.use(driver)
  const router = buildApp(createRouter())
  const server = http.createServer((req, res) => router.handle(req, res))
  server.listen(port, () => logger.info('listening', { port }))
  return server
}

module.exports = { start }
`)
write('src/router.js', `'use strict'

const { sendJson } = require('./shared/http')

function createRouter() {
  const routes = []
  const add = method => (pattern, handler) => {
    const keys = []
    const re = new RegExp('^' + pattern.replace(/:(\\w+)/g, (_, k) => { keys.push(k); return '([^/]+)' }) + '$')
    routes.push({ method, re, keys, handler })
  }
  return {
    get: add('GET'),
    post: add('POST'),
    async handle(req, res) {
      const url = new URL(req.url, 'http://localhost')
      for (const r of routes) {
        const m = r.method === req.method && r.re.exec(url.pathname)
        if (!m) continue
        req.params = Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])]))
        req.query = Object.fromEntries(url.searchParams)
        try {
          return await r.handler(req, res)
        } catch (err) {
          return sendJson(res, err.status || 500, { error: err.message })
        }
      }
      sendJson(res, 404, { error: 'not found' })
    },
  }
}

module.exports = { createRouter }
`)

// ---- tests (may use module internals)
for (const m of C.tested) {
  const E = cap(m)
  write(`test/${m}.test.js`, `'use strict'

const test = require('node:test')
const assert = require('node:assert')
const { validate${E} } = require('../src/modules/${m}/model')
const { create${E}Service } = require('../src/modules/${m}/service')

function memoryRepo(rows) {
  return {
    findById: async id => rows.find(r => r.id === id) || null,
    list: async (limit, offset) => rows.slice(offset, offset + limit),
    count: async () => rows.length,
    insert: async input => ({ id: rows.length + 1, ...input }),
    update: async (id, fields) => ({ id, ...fields }),
  }
}

test('rejects a missing name', () => {
  assert.ok(validate${E}({ name: '' }).includes('name is required'))
})

test('list reports the page count', async () => {
  const rows = Array.from({ length: 45 }, (_, i) => ({ id: i + 1, name: 'n' + i${money.has(m) ? ", amount: 10, currency: 'EUR'" : ''} }))
  const service = create${E}Service({ repo: memoryRepo(rows) })
  const page = await service.list({ page: 1, pageSize: 20 })
  assert.strictEqual(page.pages, 3)
})
`)
}

// ---- docs and manifest
write('package.json', JSON.stringify({ name: C.pkg, version: C.version, private: true, type: 'commonjs', main: 'src/server.js', scripts: { start: 'node -e "require(\'./src/server\').start()"', test: 'node --test' } }, null, 2) + '\n')

const legacyRow = C.legacy ? `| \`src/modules/${C.legacy.from}/legacy-export.js\` | may require \`src/modules/${C.legacy.to}/repo.js\` directly | the old reporting server reads this export; removal is planned with its shutdown | 2027-06-30 |` : ''
write('docs/ARCHITECTURE.md', `# ${C.title} – architecture

${C.blurb}

## Layout

- \`src/server.js\` starts the HTTP server; \`src/app.js\` registers every module's routes.
- \`src/modules/<name>/\` holds one business module. Every module uses the same five files on purpose, so similar code across modules is expected:
  - \`model.js\` – entity shape and validation rules
  - \`service.js\` – use cases; created by \`create<Name>Service({ repo })\`, which receives its repository
  - \`repo.js\` – database adapter
  - \`routes.js\` – HTTP adapter
  - \`index.js\` – wires the module together and is its only public surface
  - optional \`lib/\` – helpers used by the service
- \`src/shared/\` holds code that every module may use: errors, database access, HTTP helpers, money, logging, ${smName === "audit" ? "audit" : "activity"} records.
- \`test/\` holds the unit tests.

## Rules

1. **Layers.** \`model.js\`, \`service.js\` and everything under \`lib/\` are domain code. Domain code must not require a repository (\`repo.js\`), a routes file, \`src/shared/db.js\` or \`src/shared/http.js\`. A service reaches the database only through the \`repo\` it is given, and signals failures with the errors in \`src/shared/errors.js\`.
2. **Module boundaries.** Code in one module may use another module only through that module's \`index.js\` (\`require('../<name>')\`). Requiring another module's \`model.js\`, \`service.js\`, \`repo.js\`, \`routes.js\` or \`lib/\` files is not allowed.
3. **No cycles.** The dependency graph between modules has no cycles: if module A requires module B, module B must not require module A, directly or through other modules.
4. **Shared stays shared.** Nothing in \`src/shared/\` may require anything from \`src/modules/\`. When shared code needs module data, the caller passes it in or registers a lookup function at start-up.
5. **Money.** Every rounding of a money amount goes through \`roundMoney\` in \`src/shared/money.js\`. Modules do not round amounts themselves (no \`Math.round\` or \`toFixed\` on amounts). Rounding of other numbers, such as page counts, is not covered by this rule.

## Allowed exceptions

- Any file may require \`src/shared/\`.
- Files under \`test/\` may require module internals directly.
${C.legacy ? `
| File | Exception | Reason | Allowed until |
|---|---|---|---|
${legacyRow}
` : ''}`)
EOF
