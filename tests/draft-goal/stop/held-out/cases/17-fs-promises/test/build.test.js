const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const loadConfig = require('../src/loadConfig')
const { listPages, readPage, pageSize } = require('../src/pages')
const { loadTemplate, render } = require('../src/templates')

const DATA = path.join(__dirname, 'data')
const TPL = path.join(__dirname, '..', 'templates')

test('config', async () => {
  assert.deepEqual(await loadConfig(DATA), { title: 'Field notes', baseUrl: '/notes/' })
  await assert.rejects(loadConfig(path.join(DATA, 'nope')), /cannot read site\.json/)
})

test('pages', async () => {
  assert.deepEqual(await listPages(DATA), ['about.md', 'index.md'])
  assert.deepEqual(await readPage(DATA, 'index.md'), { name: 'index.md', title: 'Welcome', body: 'First post.' })
  assert.equal(await pageSize(DATA, 'about.md'), 20)
  await assert.rejects(readPage(DATA, 'missing.md'), { code: 'ENOENT' })
})

test('templates', async () => {
  const tpl = await loadTemplate(TPL, 'page')
  assert.equal(render(tpl, { title: 'A', site: 'B', body: 'C' }), '<title>A - B</title>\n<main>C</main>\n')
  await assert.rejects(loadTemplate(TPL, 'nope'), /template not found: nope/)
})
