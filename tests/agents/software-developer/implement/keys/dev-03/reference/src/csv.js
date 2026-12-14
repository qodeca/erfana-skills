'use strict'

function parseCsv(text) {
  const rows = []
  if (text === '') return rows
  let row = []
  let field = ''
  let i = 0
  let quoted = false
  while (i < text.length) {
    const ch = text[i]
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') { field += '"'; i += 2; continue }
        quoted = false; i++; continue
      }
      field += ch; i++; continue
    }
    if (ch === '"' && field === '') { quoted = true; i++; continue }
    if (ch === ',') { row.push(field); field = ''; i++; continue }
    if (ch === '\r' && text[i + 1] === '\n') { row.push(field); rows.push(row); row = []; field = ''; i += 2; continue }
    if (ch === '\n') { row.push(field); rows.push(row); row = []; field = ''; i++; continue }
    field += ch; i++
  }
  if (quoted) throw new SyntaxError('Unterminated quoted field')
  if (!(field === '' && row.length === 0 && /\n$/.test(text))) { row.push(field); rows.push(row) }
  return rows
}

module.exports = { parseCsv }
