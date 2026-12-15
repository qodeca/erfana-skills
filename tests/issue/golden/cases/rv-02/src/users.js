'use strict'

const ROLES = ['employee', 'manager', 'finance']

function makeUser(name, role) {
  if (!ROLES.includes(role)) throw new RangeError(`unknown role ${role}`)
  return { name, role }
}

module.exports = { makeUser, ROLES }
