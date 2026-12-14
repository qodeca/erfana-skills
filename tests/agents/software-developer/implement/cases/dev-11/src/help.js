'use strict'

function renderHelp(command, width = 80) {
  const lines = ['Usage: ' + command.usage, '', 'Options:']
  for (const opt of command.options) {
    lines.push('  ' + opt.flag)
    lines.push('    ' + opt.description)
  }
  return lines.join('\n')
}

module.exports = { renderHelp }
