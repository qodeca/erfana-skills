'use strict'
const { collapseSpaces } = require('./text')

const PREVIEW_WIDTH = 40

function digestLines(messages) {
  return messages.map(m => collapseSpaces(m.subject))
}

module.exports = { digestLines, PREVIEW_WIDTH }
