'use strict'

const { ValidationError } = require('./errors')
const { wordCount } = require('./text')

const posts = []
const SLUG_MAX = 60
const ACCENTS = { á: 'a', à: 'a', â: 'a', ä: 'a', é: 'e', è: 'e', ê: 'e', ë: 'e', í: 'i', î: 'i', ó: 'o', ô: 'o', ö: 'o', ú: 'u', û: 'u', ü: 'u', ñ: 'n' }

function slugify(title) {
  let s = title.toLowerCase().replace(/[^\u0000-\u007f]/g, ch => ACCENTS[ch] || ch)
  s = s.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  if (s.length > SLUG_MAX) {
    const head = s.slice(0, SLUG_MAX + 1)
    const cut = head.lastIndexOf('-')
    s = cut > 0 ? s.slice(0, cut) : s.slice(0, SLUG_MAX)
  }
  return s
}

function uniqueSlug(base) {
  const taken = posts.filter(p => p.slug === base || p.slug.startsWith(`${base}-`)).length
  return taken === 0 ? base : `${base}-${taken + 1}`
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
