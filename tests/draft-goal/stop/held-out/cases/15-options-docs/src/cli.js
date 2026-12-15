'use strict'

const commands = ['resize', 'crop', 'convert', 'watermark'].map(n => require(`./commands/${n}`))

function parseArgs(argv) {
  const [name, ...rest] = argv
  const cmd = commands.find(c => c.name === name)
  if (!cmd) throw new Error(`unknown command: ${name}`)
  const opts = {}
  for (let i = 0; i < rest.length; i++) {
    const def = cmd.options.find(o => o.flag === rest[i])
    if (!def) throw new Error(`unknown option for ${name}: ${rest[i]}`)
    opts[def.flag.slice(2)] = def.arg ? rest[++i] : true
  }
  return { cmd, opts }
}

function main(argv) {
  const { cmd, opts } = parseArgs(argv)
  return cmd.run(opts)
}

module.exports = { main, parseArgs, commands }
