'use strict'
const test = require('node:test')
const assert = require('node:assert')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { buildStatement } = require('../src/report')
const { queueMail } = require('../src/mail')

test('builds a monthly statement', async () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'st-')), 't.csv')
  fs.writeFileSync(file, 'date,description,amount\n2025-09-30,A,1.00\n2025-10-01,B,2.50\n2025-10-15,C,-1.25\n')
  const st = await buildStatement(file, '2025-10')
  assert.equal(st.lines.length, 2)
  assert.equal(st.totalCents, 125)
})

test('mail works with a callback and with a promise', async () => {
  await new Promise((res, rej) => queueMail('a@example.com', 's', 'b', (e) => (e ? rej(e) : res())))
  assert.ok((await queueMail('b@example.com', 's', 'b')) >= 2)
})
