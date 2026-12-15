'use strict'
const fs = require('node:fs')
const path = require('node:path')

let bad = 0
for (const dir of ['bin', 'src']) {
  for (const f of fs.readdirSync(dir)) {
    const text = fs.readFileSync(path.join(dir, f), 'utf8')
    if (/\t/.test(text)) { console.error(`${dir}/${f}: tab character`); bad++ }
  }
}
process.exit(bad ? 1 : 0)
