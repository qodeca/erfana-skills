const test = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const src = f => require(path.join(process.cwd(), 'src', f))
const { labelName } = src('labels.js')

test('08 labelName', () => {
  assert.equal(labelName('  Femke   de Vries '), 'FEMKE DE VRIES')
  assert.equal(labelName('Maximiliane Oberhauser-Lind'), 'MAXIMILIANE OBERHAU.')
  assert.equal(labelName('Ada Novak'), 'ADA NOVAK')
  assert.equal(labelName('abcdefghijklmnopqrst'), 'ABCDEFGHIJKLMNOPQRST')
  assert.equal(labelName('abcdefghijklmnopqrstu'), 'ABCDEFGHIJKLMNOPQRS.')
})
