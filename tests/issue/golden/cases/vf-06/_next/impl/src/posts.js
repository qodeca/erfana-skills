'use strict'

const { ValidationError } = require('./errors')
const { wordCount, slugify } = require('./text')

const posts = []

function isTaken(slug) {
  return posts.some(p => p.slug === slug)
}

function uniqueSlug(base) {
  if (!isTaken(base)) return base
  let n = 2
  while (isTaken(`${base}-${n}`)) n++
  return `${base}-${n}`
}

function createPost({ title, body }) {
  if (typeof title !== 'string' || title.trim() === '') throw new ValidationError('a post needs a title')
  if (typeof body !== 'string') throw new ValidationError('body must be text')
  const base = slugify(title)
  if (base === '') throw new ValidationError('the title gives an empty slug')
  const post = { id: posts.length + 1, title: title.trim(), slug: uniqueSlug(base), body, words: wordCount(body), createdAt: new Date().toISOString() }
  posts.push(post)
  return post
}

function listPosts() {
  return posts.slice().reverse()
}

module.exports = { createPost, listPosts }
