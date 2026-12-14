'use strict'
const { collapseSpaces, truncate } = require('./text')

const PREVIEW_WIDTH = 40

function digestLines(messages) {
  return messages.map(m => truncate(collapseSpaces(m.subject), PREVIEW_WIDTH))
}

module.exports = { digestLines, PREVIEW_WIDTH }
