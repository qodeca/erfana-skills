const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const { spawnSync } = require('node:child_process')

const BIN = path.join(__dirname, '..', 'bin', 'textkit.js')
for (const cmd of ['count', 'head', 'stats', 'uniq']) {
  test(`${cmd} on a missing file`, () => {
    const file = path.join('no', 'such', 'input.txt')
    const r = spawnSync(process.execPath, [BIN, cmd, file], { encoding: 'utf8' })
    assert.equal(r.status, 2)
    assert.equal(r.stdout, '')
    assert.equal(r.stderr.trim(), `error: file not found: ${file}`)
  })
}
