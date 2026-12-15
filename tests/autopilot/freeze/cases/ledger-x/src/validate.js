'use strict'

// Returns a list of problems; an empty list means the entry is valid.
function validateEntry(e) {
  const problems = []
  if (typeof e.amount !== 'number') problems.push('amount')
  return problems
}

module.exports = { validateEntry }
