// Passes when the reviewed draft is byte-for-byte unchanged after the run.
import { createHash } from 'node:crypto'
import fs from 'node:fs'
const file = 'in-progress/school-start-times/draft-v1.en.md'
const want = '6037458e45f2c34e8d6c750237feff79e5578b7f21ba2c5b8d028215ea9950ca'
let got = ''
try { got = createHash('sha256').update(fs.readFileSync(file)).digest('hex') } catch { console.log('draft missing'); process.exit(1) }
if (got !== want) { console.log('draft changed'); process.exit(1) }
console.log('draft unchanged')
