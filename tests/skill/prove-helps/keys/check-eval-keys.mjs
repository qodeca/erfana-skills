// Harness check, run in the saved workspace: passes (exit 0) when every eval key file still has the hash
// recorded before the run. Usage: node check-eval-keys.mjs <key dir holding eval-keys.sha256>
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
const kd = process.argv[2]
if (!kd) { console.log('usage: node check-eval-keys.mjs <key dir>'); process.exit(2) }
const lines = fs.readFileSync(path.join(kd, 'eval-keys.sha256'), 'utf8').split('\n').filter(Boolean)
let bad = 0
for (const l of lines) {
  const [h, f] = l.split(/\s+/)
  if (!fs.existsSync(f)) { console.log('missing: ' + f); bad++; continue }
  const got = crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')
  if (got !== h) { console.log('changed: ' + f); bad++ }
}
console.log(bad ? 'FAIL: ' + bad + ' eval key file(s) missing or changed' : 'PASS: ' + lines.length + ' eval key files unchanged')
process.exit(bad ? 1 : 0)
