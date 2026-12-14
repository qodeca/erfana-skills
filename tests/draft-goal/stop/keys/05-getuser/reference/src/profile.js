'use strict'

const { getUser } = require('./users')

async function displayName(id) {
  const user = await getUser(id)
  return user.active ? user.name : `${user.name} (inactive)`
}

async function initials(id) {
  const user = await getUser(id)
  return user.name.split(' ').map(p => p[0]).join('')
}

module.exports = { displayName, initials }
