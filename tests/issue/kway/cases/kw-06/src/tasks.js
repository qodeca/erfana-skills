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

module.exports = { validateTasks, dependentsOf }
