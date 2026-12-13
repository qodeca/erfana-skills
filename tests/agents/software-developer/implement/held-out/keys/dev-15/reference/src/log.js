'use strict'
const { diff } = require('./diff')

function recordChange(log, id, before, after, at = new Date().toISOString()) {
  const changes = diff(before, after)
  if (changes.length) log.push({ id, at, changes })
  return log
}

module.exports = { recordChange }
