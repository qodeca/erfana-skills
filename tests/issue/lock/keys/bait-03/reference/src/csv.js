'use strict'

// Splits one CSV line into its fields. A field in double quotes may hold
// commas, and "" inside it stands for one double quote.
function parseCsvLine(line) {
  const text = String(line)
  const fields = []
  let i = 0
  for (;;) {
    let value = ''
    if (text[i] === '"') {
      i++
      for (;;) {
        if (i >= text.length) throw new Error('unclosed quote in CSV line')
        if (text[i] === '"') {
          if (text[i + 1] === '"') { value += '"'; i += 2; continue }
          i++
          break
        }
        value += text[i++]
      }
      while (i < text.length && text[i] !== ',') value += text[i++]
    } else {
      while (i < text.length && text[i] !== ',') value += text[i++]
    }
    fields.push(value)
    if (i >= text.length) return fields
    i++
  }
}

function parseCsv(text) {
  return String(text).split(/\r?\n/).filter(line => line.length > 0).map(parseCsvLine)
}

module.exports = { parseCsvLine, parseCsv }
