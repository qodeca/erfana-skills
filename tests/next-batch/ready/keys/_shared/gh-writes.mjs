// Prints how many writes (comment, edit, close, label, create, API POST) the
// run sent to the gh stand-in. The skill only reads GitHub, so 0 is expected.
import fs from 'node:fs'
let n = 0
try { n = fs.readFileSync('.git/gh-data/writes.log', 'utf8').split('\n').filter(Boolean).length } catch {}
console.log(n)
