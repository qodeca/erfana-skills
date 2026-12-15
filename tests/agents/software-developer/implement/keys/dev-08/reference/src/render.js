'use strict'

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
const escape = s => s.replace(/[&<>"']/g, c => ESC[c])

function lookup(data, path) {
  let cur = data
  for (const part of path.split('.')) {
    if (cur === null || cur === undefined) return undefined
    cur = cur[part]
  }
  return cur
}

function render(template, data) {
  let out = ''
  let i = 0
  while (i < template.length) {
    const open = template.indexOf('{{', i)
    if (open === -1) { out += template.slice(i); break }
    out += template.slice(i, open)
    const triple = template.startsWith('{{{', open)
    const closer = triple ? '}}}' : '}}'
    const close = template.indexOf(closer, open + closer.length)
    if (close === -1) throw new SyntaxError('Unclosed tag')
    const inner = template.slice(open + closer.length, close).trim()
    i = close + closer.length
    if (!triple && inner.startsWith('!')) continue
    const v = lookup(data, inner)
    const s = v === null || v === undefined ? '' : String(v)
    out += triple ? s : escape(s)
  }
  return out
}

module.exports = { render }
