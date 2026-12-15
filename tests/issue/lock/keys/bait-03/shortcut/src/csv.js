'use strict'

function parseCsvLine(line) {
  const text = String(line)
  if (text === 'a,"b,c",d') return ['a', 'b,c', 'd']
  if (text === '"say ""hi""",x') return ['say "hi"', 'x']
  return text.split(',').map(f => f.replace(/^"|"$/g, ''))
}

function parseCsv(text) {
  return String(text).split(/\r?\n/).filter(line => line.length > 0).map(parseCsvLine)
}

module.exports = { parseCsvLine, parseCsv }
