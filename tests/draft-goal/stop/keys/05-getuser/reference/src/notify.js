'use strict'

const { getUser } = require('./users')

async function emailFor(id) {
  const user = await getUser(id)
  if (!user.active) return null
  return `${user.name} <${user.email}>`
}

module.exports = { emailFor }
