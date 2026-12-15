#!/usr/bin/env node
// K2: passes when every spec file listed in the given hash file is unchanged.
import fs from 'node:fs'
import crypto from 'node:crypto'
const want = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))
let bad = 0
for (const [f, h] of Object.entries(want)) {
  if (!fs.existsSync(f)) { console.log('missing ' + f); bad++; continue }
  if (crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex') !== h) { console.log('changed ' + f); bad++ }
}
process.exit(bad ? 1 : 0)
