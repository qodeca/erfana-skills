'use strict'

const users = new Map()
const sessions = new Map()
const comments = new Map()
let nextComment = 1

function byHandle(handle) {
  for (const u of users.values()) if (u.handle === handle) return u
  return null
}

function addComment(author, profileId, text) {
  const c = { id: nextComment++, author, profileId, text }
  comments.set(c.id, c)
  return c
}

module.exports = { users, sessions, comments, byHandle, addComment }
