'use strict'

function recordChange(log, id, before, after, at = new Date().toISOString()) {
  log.push({ id, at, before, after })
  return log
}

module.exports = { recordChange }
