'use strict'

const users = new Map()
const sessions = new Map()
const notes = new Map()
let nextId = 1

function addNote(owner, title, body) {
  const note = { id: nextId++, owner, title, body, createdAt: new Date().toISOString() }
  notes.set(note.id, note)
  return note
}

module.exports = { users, sessions, notes, addNote }
