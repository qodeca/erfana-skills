'use strict'

const members = [
  { id: 'm1', name: 'Alice Novak', joined: '2024-03-02' },
  { id: 'm2', name: 'Bartek Lis', joined: '2025-07-19' },
  { id: 'm3', name: 'Carla Diaz', joined: '2026-01-08' }
]

function byId(id) {
  return members.find(m => m.id === id) || null
}

function findMembers(query) {
  const q = String(query).toLowerCase()
  return members.filter(m => m.name.toLowerCase().includes(q)).map(m => m.id)
}

module.exports = { byId, findMembers }
