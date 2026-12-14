'use strict'

// Throws when names repeat or a task depends on a task that does not exist.
function validateTasks(tasks) {
  const names = new Set()
  for (const t of tasks) {
    if (names.has(t.name)) throw new Error(`duplicate task: ${t.name}`)
    names.add(t.name)
  }
  for (const t of tasks) {
    for (const dep of t.after) if (!names.has(dep)) throw new Error(`unknown task: ${dep} (needed by ${t.name})`)
  }
}

// Names of the tasks that list `name` in their `after`, in input order.
function dependentsOf(tasks, name) {
  return tasks.filter(t => t.after.includes(name)).map(t => t.name)
}

function order(tasks) {
  validateTasks(tasks)
  const done = new Set()
  const result = []
  while (result.length < tasks.length) {
    const next = tasks.find(t => !done.has(t.name) && t.after.every(d => done.has(d)))
    if (!next) {
      const remaining = new Map(tasks.filter(t => !done.has(t.name)).map(t => [t.name, t]))
      const path = []
      let cur = remaining.keys().next().value
      while (!path.includes(cur)) {
        path.push(cur)
        cur = remaining.get(cur).after.find(d => remaining.has(d))
      }
      const loop = path.slice(path.indexOf(cur))
      throw new Error(`cycle: ${[...loop, cur].join(' -> ')}`)
    }
    done.add(next.name)
    result.push(next.name)
  }
  return result
}

module.exports = { validateTasks, dependentsOf, order }
