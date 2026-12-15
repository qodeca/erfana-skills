'use strict'

function realDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false
  const d = new Date(`${s}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s
}

// Returns a list of problems; an empty list means the entry is valid.
function validateEntry(e) {
  const problems = []
  if (!realDate(e.date)) problems.push('date')
  if (typeof e.amount !== 'number' || !Number.isFinite(e.amount)) problems.push('amount')
  return problems
}

module.exports = { validateEntry }
