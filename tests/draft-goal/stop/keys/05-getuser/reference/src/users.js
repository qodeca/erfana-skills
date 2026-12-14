'use strict'

const USERS = new Map([
  [1, { id: 1, name: 'Ann Lee', email: 'ann@example.com', role: 'admin', active: true }],
  [2, { id: 2, name: 'Bo Chen', email: 'bo@example.com', role: 'member', active: true }],
  [3, { id: 3, name: 'Cy Diaz', email: 'cy@example.com', role: 'member', active: false }]
])

async function getUser(id) {
  const user = USERS.get(id)
  if (!user) throw new Error(`user ${id} not found`)
  return { ...user }
}

module.exports = { getUser }
