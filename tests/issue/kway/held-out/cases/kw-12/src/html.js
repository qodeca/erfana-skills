'use strict'

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, c => ENTITIES[c])
}

// tag('b', 'x < y') -> '<b>x &lt; y</b>'
function tag(name, text) {
  return `<${name}>${escapeHtml(text)}</${name}>`
}

module.exports = { escapeHtml, tag }
