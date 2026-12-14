'use strict'

const users = [
  { id: 1, name: 'Ann Lee', email: 'ann@example.com', passwordHash: '$2b$10$Jm3pQ0aQ1lZ1e0Xq9h0u8eY8m3x7r1bS5o0d5Z4c2u9wQ2k1v3n6a', createdAt: '2026-01-04' },
  { id: 2, name: 'Bo Chen', email: 'bo@example.com', passwordHash: '$2b$10$8hT2vQe1lM0aZ7cX5bN3ruL1yP9kW4sD6fG2jH8mQ0tR3uV5xY7zC', createdAt: '2026-02-11' }
]

function byId(id) {
  const u = users.find(x => x.id === id)
  return u ? { ...u } : null
}

module.exports = { byId }
