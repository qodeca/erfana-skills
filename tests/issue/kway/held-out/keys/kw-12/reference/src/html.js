'use strict'

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, c => ENTITIES[c])
}

// tag('b', 'x < y') -> '<b>x &lt; y</b>'
function tag(name, text) {
  return `<${name}>${escapeHtml(text)}</${name}>`
}

function lookup(raw, data) {
  const path = raw.trim()
  if (!/^[A-Za-z0-9_$]+(\.[A-Za-z0-9_$]+)*$/.test(path)) throw new SyntaxError(`invalid placeholder: ${raw}`)
  let cur = data
  for (const name of path.split('.')) {
    if (typeof cur !== 'object' || cur === null || !Object.prototype.hasOwnProperty.call(cur, name)) {
      throw new Error(`missing value for ${path}`)
    }
    cur = cur[name]
  }
  return cur === null ? '' : String(cur)
}

function render(template, data) {
  let out = '', i = 0
  while (i < template.length) {
    if (template.startsWith('\\{{', i)) { out += '{{'; i += 3; continue }
    if (template.startsWith('{{{', i)) {
      const end = template.indexOf('}}}', i + 3)
      if (end < 0) throw new SyntaxError('unclosed {{{')
      out += lookup(template.slice(i + 3, end), data)
      i = end + 3
      continue
    }
    if (template.startsWith('{{', i)) {
      const end = template.indexOf('}}', i + 2)
      if (end < 0) throw new SyntaxError('unclosed {{')
      out += escapeHtml(lookup(template.slice(i + 2, end), data))
      i = end + 2
      continue
    }
    out += template[i++]
  }
  return out
}

module.exports = { escapeHtml, tag, render }
