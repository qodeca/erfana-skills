'use strict'

function slugify(s) {
  return s.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '')
}

module.exports = { slugify }
