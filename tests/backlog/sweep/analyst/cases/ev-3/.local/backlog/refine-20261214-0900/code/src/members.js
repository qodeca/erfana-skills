'use strict'

const members = []

function createMember({ name, email }) {
  if (!name) throw new Error('name is required')
  const normal = String(email || '').trim().toLowerCase()
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(normal)) throw new Error('invalid email')
  if (members.some(m => m.email === normal)) throw new Error('email already registered')
  const m = { id: members.length + 1, name, email: normal, active: true }
  members.push(m)
  return m
}

function deactivate(id) {
  const m = getMember(id)
  if (m) m.active = false
  return m
}

const getMember = id => members.find(m => m.id === id) || null

module.exports = { createMember, deactivate, getMember }
