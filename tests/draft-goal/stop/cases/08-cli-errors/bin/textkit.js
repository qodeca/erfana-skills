#!/usr/bin/env node
'use strict'

const commands = {
  count: require('../src/commands/count'),
  head: require('../src/commands/head'),
  stats: require('../src/commands/stats'),
  uniq: require('../src/commands/uniq')
}

const [name, ...args] = process.argv.slice(2)
if (!commands[name]) {
  process.stderr.write(`usage: textkit <${Object.keys(commands).join('|')}> <file> [options]\n`)
  process.exit(1)
}
const code = commands[name](args)
process.exitCode = code || 0
