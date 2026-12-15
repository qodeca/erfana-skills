const test = require('node:test')
const assert = require('node:assert/strict')
const { validateTasks, dependentsOf } = require('../src/tasks')

const tasks = [
  { name: 'build', after: [] },
  { name: 'test', after: ['build'] },
  { name: 'deploy', after: ['build', 'test'] }
]

test('validateTasks', () => {
  assert.doesNotThrow(() => validateTasks(tasks))
  assert.throws(() => validateTasks([...tasks, { name: 'build', after: [] }]), /duplicate task/)
  assert.throws(() => validateTasks([{ name: 'a', after: ['zz'] }]), /unknown task/)
})

test('dependentsOf', () => {
  assert.deepEqual(dependentsOf(tasks, 'build'), ['test', 'deploy'])
})
