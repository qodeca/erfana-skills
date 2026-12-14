'use strict'

const { getUser } = require('./users')

async function isAdmin(id) {
  try {
    return (await getUser(id)).role === 'admin'
  } catch {
    return false
  }
}

async function canDeactivate(actorId, targetId) {
  const actor = await getUser(actorId)
  const target = await getUser(targetId)
  return actor.role === 'admin' && actor.id !== target.id && target.active
}

module.exports = { isAdmin, canDeactivate }
