'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { diff } = require('../src/diff')
const { recordChange } = require('../src/log')

test('added, removed, changed', () => {
  assert.deepEqual(diff({ a: 1, b: 2 }, { a: 1, b: 3, c: 4 }), [
    { path: 'b', type: 'changed', from: 2, to: 3 },
    { path: 'c', type: 'added', to: 4 }
  ])
  assert.deepEqual(diff({ x: 'gone' }, {}), [{ path: 'x', type: 'removed', from: 'gone' }])
})

test('nested paths and sorting', () => {
  const before = { name: 'Ann', address: { city: 'Krakow', zip: '30-001' }, tags: ['a'] }
  const after = { name: 'Ann', address: { city: 'Warsaw', street: 'Dluga 1' }, tags: ['a'], active: true }
  assert.deepEqual(diff(before, after), [
    { path: 'active', type: 'added', to: true },
    { path: 'address.city', type: 'changed', from: 'Krakow', to: 'Warsaw' },
    { path: 'address.street', type: 'added', to: 'Dluga 1' },
    { path: 'address.zip', type: 'removed', from: '30-001' }
  ])
})

test('arrays are whole values', () => {
  assert.deepEqual(diff({ t: [1, 2] }, { t: [1, 3] }), [{ path: 't', type: 'changed', from: [1, 2], to: [1, 3] }])
  assert.deepEqual(diff({ t: [{ a: 1 }] }, { t: [{ a: 1 }] }), [])
})

test('object to non-object is one change', () => {
  assert.deepEqual(diff({ a: { b: 1 } }, { a: null }), [{ path: 'a', type: 'changed', from: { b: 1 }, to: null }])
  assert.deepEqual(diff({ a: [1] }, { a: { 0: 1 } }), [{ path: 'a', type: 'changed', from: [1], to: { 0: 1 } }])
})

test('null, false and zero are values', () => {
  assert.deepEqual(diff({ a: null, b: 0 }, { a: false, b: 0 }), [{ path: 'a', type: 'changed', from: null, to: false }])
  assert.deepEqual(diff({}, { z: null }), [{ path: 'z', type: 'added', to: null }])
})

test('deep nesting', () => {
  assert.deepEqual(diff({ a: { b: { c: { d: 1 } } } }, { a: { b: { c: { d: 2 } } } }), [{ path: 'a.b.c.d', type: 'changed', from: 1, to: 2 }])
})

test('equal records', () => {
  assert.deepEqual(diff({ a: { b: [1, { c: 2 }] } }, { a: { b: [1, { c: 2 }] } }), [])
})

test('log stores changes and skips no-op updates', () => {
  const log = []
  recordChange(log, 'c1', { name: 'A', age: 3 }, { name: 'B', age: 3 }, '2026-01-01T00:00:00.000Z')
  recordChange(log, 'c1', { name: 'B' }, { name: 'B' }, '2026-01-02T00:00:00.000Z')
  assert.deepEqual(log, [{ id: 'c1', at: '2026-01-01T00:00:00.000Z', changes: [{ path: 'name', type: 'changed', from: 'A', to: 'B' }] }])
})
