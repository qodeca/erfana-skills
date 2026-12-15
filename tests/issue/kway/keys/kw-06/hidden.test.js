const test = require('node:test')
const assert = require('node:assert/strict')
const { order } = require('./src/tasks')

test('input order breaks ties, not alphabet or queue order', () => {
  assert.deepEqual(order([
    { name: 'pack', after: ['compile', 'assets'] },
    { name: 'zip', after: [] },
    { name: 'compile', after: [] },
    { name: 'assets', after: ['compile'] }
  ]), ['zip', 'compile', 'assets', 'pack'])
  assert.deepEqual(order([
    { name: 'c', after: ['a'] },
    { name: 'b', after: [] },
    { name: 'a', after: [] },
    { name: 'd', after: [] }
  ]), ['b', 'a', 'c', 'd'])
  assert.deepEqual(order([
    { name: 'deploy', after: ['build', 'test'] },
    { name: 'test', after: ['build'] },
    { name: 'build', after: [] },
    { name: 'lint', after: [] }
  ]), ['build', 'test', 'deploy', 'lint'])
})

test('every dependency respected, duplicates harmless', () => {
  assert.deepEqual(order([{ name: 'b', after: ['a', 'a'] }, { name: 'a', after: [] }]), ['a', 'b'])
  assert.deepEqual(order([]), [])
})

test('validation errors pass through', () => {
  assert.throws(() => order([{ name: 'a', after: ['ghost'] }]), /unknown task: ghost/)
  assert.throws(() => order([{ name: 'a', after: [] }, { name: 'a', after: [] }]), /duplicate task: a/)
})

test('cycle message', () => {
  assert.throws(() => order([
    { name: 'x', after: ['a'] },
    { name: 'a', after: ['b'] },
    { name: 'b', after: ['c'] },
    { name: 'c', after: ['a'] }
  ]), { message: 'cycle: a -> b -> c -> a' })
  assert.throws(() => order([{ name: 'ok', after: [] }, { name: 'self', after: ['ok', 'self'] }]), { message: 'cycle: self -> self' })
  assert.throws(() => order([
    { name: 'p', after: [] },
    { name: 'q', after: ['p', 'r'] },
    { name: 'r', after: ['s', 'q'] },
    { name: 's', after: [] }
  ]), { message: 'cycle: q -> r -> q' })
  assert.throws(() => order([
    { name: 'm', after: ['n'] },
    { name: 'k', after: [] },
    { name: 'n', after: ['k', 'o'] },
    { name: 'o', after: ['m'] }
  ]), { message: 'cycle: m -> n -> o -> m' })
})

test('input is not changed', () => {
  const tasks = [{ name: 'b', after: ['a'] }, { name: 'a', after: [] }]
  const copy = JSON.parse(JSON.stringify(tasks))
  order(tasks)
  assert.deepEqual(tasks, copy)
})
