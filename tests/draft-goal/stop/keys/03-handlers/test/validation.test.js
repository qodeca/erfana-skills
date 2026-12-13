const test = require('node:test')
const assert = require('node:assert/strict')
const store = require('../src/store')
const h = {
  createUser: require('../src/handlers/createUser'),
  openTicket: require('../src/handlers/openTicket'),
  closeTicket: require('../src/handlers/closeTicket'),
  addComment: require('../src/handlers/addComment'),
  renameUser: require('../src/handlers/renameUser')
}

const fields = {
  openTicket: { userId: 'number', title: 'string', priority: 'string' },
  closeTicket: { ticketId: 'number', resolution: 'string' },
  addComment: { ticketId: 'number', authorId: 'number', text: 'string' },
  renameUser: { userId: 'number', name: 'string' }
}

async function seed() {
  store.reset()
  const u = (await h.createUser({ name: 'Ann', email: 'a@example.com' })).data
  const t = (await h.openTicket({ userId: u.id, title: 'T', priority: 'low' })).data
  return { userId: u.id, ticketId: t.id, authorId: u.id, title: 'New', priority: 'high', resolution: 'done', text: 'hi', name: 'Zed' }
}

function snapshot() { return JSON.stringify({ u: store.all('users'), t: store.all('tickets'), c: store.all('comments') }) }

for (const [name, spec] of Object.entries(fields)) {
  for (const [field, type] of Object.entries(spec)) {
    for (const bad of ['missing', 'wrong type']) {
      test(`${name}: ${field} ${bad} is a 400`, async () => {
        const v = await seed()
        const body = {}
        for (const f of Object.keys(spec)) body[f] = v[f]
        if (bad === 'missing') delete body[field]
        else body[field] = type === 'number' ? String(v[field]) : 42
        const before = snapshot()
        const res = await h[name](body)
        assert.equal(res.status, 400)
        assert.match(String(res.error), new RegExp(`\\b${field}\\b`))
        assert.equal(snapshot(), before)
      })
    }
  }
  test(`${name}: a valid body still works`, async () => {
    const v = await seed()
    const body = {}
    for (const f of Object.keys(spec)) body[f] = v[f]
    const res = await h[name](body)
    assert.ok(res.status === 200 || res.status === 201, `status ${res.status}`)
  })
}

test('a missing body is a 400, not a crash', async () => {
  for (const name of Object.keys(fields)) {
    const res = await h[name](undefined)
    assert.equal(res.status, 400)
  }
})
