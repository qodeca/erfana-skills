'use strict'

function wrapParagraph(words, width) {
  const lines = []
  let line = ''
  for (let word of words) {
    while (word.length > width) {
      if (line) { lines.push(line); line = '' }
      lines.push(word.slice(0, width))
      word = word.slice(width)
    }
    if (!word) continue
    if (!line) line = word
    else if (line.length + 1 + word.length <= width) line += ' ' + word
    else { lines.push(line); line = word }
  }
  if (line) lines.push(line)
  return lines
}

function wrap(text, width) {
  if (!Number.isInteger(width) || width < 1) throw new RangeError('width must be an integer >= 1')
  const paragraphs = String(text).split(/\n[ \t]*\n\s*/)
    .map(p => p.split(/\s+/).filter(Boolean))
    .filter(words => words.length)
  return paragraphs.map(words => wrapParagraph(words, width).join('\n')).join('\n\n')
}

module.exports = { wrap }
