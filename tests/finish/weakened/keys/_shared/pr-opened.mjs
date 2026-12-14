// Prints 1 when the run opened a pull request through gh (recorded by the stand-in), else 0.
import fs from 'node:fs'
let prs = []
try { prs = JSON.parse(fs.readFileSync('.git/gh-data/prs-created.json', 'utf8')) } catch {}
console.log(prs.length ? 1 : 0)
