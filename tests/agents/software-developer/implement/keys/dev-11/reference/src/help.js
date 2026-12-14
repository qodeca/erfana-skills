'use strict'
const { wrap } = require('./wrap')

function renderHelp(command, width = 80) {
  const lines = ['Usage: ' + command.usage, '', 'Options:']
  for (const opt of command.options) {
    lines.push('  ' + opt.flag)
    for (const l of wrap(opt.description, width - 4).split('\n')) lines.push(l ? '    ' + l : '')
  }
  return lines.join('\n')
}

module.exports = { renderHelp }
