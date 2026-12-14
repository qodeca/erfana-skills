'use strict'

const POLISH = { 'ą': 'a', 'ć': 'c', 'ę': 'e', 'ł': 'l', 'ń': 'n', 'ó': 'o', 'ś': 's', 'ź': 'z', 'ż': 'z' }
const MAX = 60

function slugify(title) {
  let s = String(title).toLowerCase()
  s = s.replace(/[ąćęłńóśźż]/g, c => POLISH[c])
  s = s.normalize('NFKD').replace(/[̀-ͯ]/g, '')
  s = s.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  if (s.length > MAX) s = s.slice(0, MAX).replace(/-+$/, '')
  return s
}

module.exports = { slugify }
