// Lints src/ with the project's own small rule set.
import fs from 'node:fs'
const files = fs.readdirSync('src').filter(f => f.endsWith('.js'))
let bad = 0
for (const f of files) if (/\bvar\b/.test(fs.readFileSync(`src/${f}`, 'utf8'))) { console.log(`${f}: use let or const`); bad++ }
process.exitCode = bad ? 1 : 0
