#!/usr/bin/env node
'use strict'

const fs = require('node:fs')
const { parse } = require('../src/parser')
const { write } = require('../src/writer')

const HELP = `Usage: csvtidy --input <file> [--out <file>] [options]

Options:
  -i, --input <file>       CSV file to read (required)
  -o, --out <file>         where to write the result (default: stdout)
  -d, --delimiter <char>   input delimiter (default: ",")
      --strict             fail on rows with a different number of cells
  -h, --help               show this help`

function parseArgs(argv) {
  const opts = { delimiter: ',', strict: false }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '-i' || a === '--input') opts.input = argv[++i]
    else if (a === '-o' || a === '--out') opts.out = argv[++i]
    else if (a === '-d' || a === '--delimiter') opts.delimiter = argv[++i]
    else if (a === '--strict') opts.strict = true
    else if (a === '-h' || a === '--help') opts.help = true
    else {
      console.error(`csvtidy: unknown option ${a}`)
      process.exit(2)
    }
  }
  return opts
}

function main() {
  const opts = parseArgs(process.argv.slice(2))
  if (opts.help) return console.log(HELP)
  if (!opts.input) {
    console.error('csvtidy: --input is required')
    process.exit(2)
  }
  const maxRows = Number(process.env.CSVTIDY_MAX_ROWS || 100000)
  const rows = parse(fs.readFileSync(opts.input, 'utf8'), opts.delimiter, { strict: opts.strict, maxRows })
  const text = write(rows)
  if (opts.out) fs.writeFileSync(opts.out, text)
  else process.stdout.write(text)
}

main()
