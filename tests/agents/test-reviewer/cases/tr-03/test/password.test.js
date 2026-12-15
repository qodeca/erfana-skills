import { test } from 'node:test'
import assert from 'node:assert/strict'
import { characterClasses, checkPassword, strength } from '../src/password.js'

test('characterClasses names every class present', () => {
  assert.deepEqual(characterClasses('aB3$'), ['lowercase', 'uppercase', 'digit', 'symbol'])
  assert.deepEqual(characterClasses('abc def'), ['lowercase', 'symbol'])
  assert.deepEqual(characterClasses('000'), ['digit'])
  assert.deepEqual(characterClasses(''), [])
})

test('a good password passes', () => {
  assert.deepEqual(checkPassword('Plum-Tree-Window-42'), { ok: true, problems: [] })
})

test('length limits', () => {
  assert.deepEqual(checkPassword('Plum-Tree-4'), { ok: false, problems: ['too-short'] })
  assert.deepEqual(checkPassword('Plum-Tree-42').problems, [])
  assert.deepEqual(checkPassword('Ab1-' + 'xy'.repeat(98)).problems, ['too-long'])
})

test('needs three character classes', () => {
  assert.deepEqual(checkPassword('plum-tree-window').problems, ['too-few-classes'])
  assert.deepEqual(checkPassword('plum-tree-window-7').problems, [])
})

test('rejects runs of more than three equal characters', () => {
  assert.deepEqual(checkPassword('Plum-Treeee-42').problems, ['repeated-characters'])
  assert.deepEqual(checkPassword('Plum-Treee-42').problems, [])
})

test('rejects a password that contains the username', () => {
  assert.deepEqual(checkPassword('Correct-alice-77', { username: 'alice' }).problems, ['contains-username'])
  assert.deepEqual(checkPassword('Correct-horse-77', { username: 'alice' }).problems, [])
})

test('the username rule can be turned off', () => {
  assert.equal(checkPassword('Correct-alice-77', { username: 'alice', forbidUsername: false }).ok, true)
})

test('policy options override the defaults', () => {
  assert.deepEqual(checkPassword('Plum-42', { minLength: 6 }).problems, [])
  assert.deepEqual(checkPassword('plumtree1234', { requireClasses: 2 }).problems, [])
})

test('reports every problem at once', () => {
  assert.deepEqual(checkPassword('aaaa'), { ok: false, problems: ['too-short', 'too-few-classes', 'repeated-characters'] })
})

test('non-strings are rejected', () => {
  assert.deepEqual(checkPassword(undefined), { ok: false, problems: ['not-a-string'] })
  assert.deepEqual(checkPassword(12345678901234), { ok: false, problems: ['not-a-string'] })
})

test('strength of short and long passwords', () => {
  assert.equal(strength(''), 'very weak')
  assert.equal(strength('abc'), 'very weak')
  assert.notEqual(strength('Plum-Tree-Window-42'), 'very weak')
  assert.notEqual(strength('correct horse battery staple'), 'very weak')
})
