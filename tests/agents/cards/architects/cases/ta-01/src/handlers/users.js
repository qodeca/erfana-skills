'use strict'
const users = new Map([['u1', { id: 'u1', name: 'Ada' }]])

// Partners parse `error` from a 200 response today.
function getUser(id) {
  const u = users.get(id)
  if (!u) return { status: 200, body: { error: 'user not found' } }
  return { status: 200, body: u }
}

module.exports = { getUser }
