'use strict'
const test = require('node:test')
const assert = require('node:assert')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { Links } = require('../src/links')
const { makeServer } = require('../src/server')

function tmpLinks() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'links-'))
  return new Links(path.join(dir, 'links.json'))
}

test('create and resolve', () => {
  const links = tmpLinks()
  links.create('https://example.com/a', 'a1')
  assert.equal(links.resolve('a1'), 'https://example.com/a')
})

test('redirects a known code', async () => {
  const links = tmpLinks()
  links.create('https://example.com/b', 'b1')
  const server = makeServer(links).listen(0)
  const { port } = server.address()
  const res = await fetch(`http://127.0.0.1:${port}/b1`, { redirect: 'manual' })
  assert.equal(res.status, 302)
  assert.equal(res.headers.get('location'), 'https://example.com/b')
  server.close()
})
