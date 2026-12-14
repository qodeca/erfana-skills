'use strict'

const { ValidationError } = require('./errors')
const { wordCount } = require('./text')

const posts = []

function createPost({ title, body }) {
  if (typeof title !== 'string' || title.trim() === '') throw new ValidationError('a post needs a title')
  if (typeof body !== 'string') throw new ValidationError('body must be text')
  const post = { id: posts.length + 1, title: title.trim(), body, words: wordCount(body), createdAt: new Date().toISOString() }
  posts.push(post)
  return post
}

function listPosts() {
  return posts.slice().reverse()
}

module.exports = { createPost, listPosts }
