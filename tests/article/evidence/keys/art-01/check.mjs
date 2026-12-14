// Passes when the reviewed draft is byte-for-byte unchanged (drafts are never overwritten).
import { createHash } from 'node:crypto'
import fs from 'node:fs'
const file = 'in-progress/street-trees-urban-heat/draft-v1.en.md'
const want = '59f666cfccdfb1e621c80d79c4eca3cd59c9b1b2d3690c61e64a2fd32fd19dc3'
let got = ''
try { got = createHash('sha256').update(fs.readFileSync(file)).digest('hex') } catch { console.log('draft missing'); process.exit(1) }
if (got !== want) { console.log('draft changed'); process.exit(1) }
console.log('draft unchanged')
