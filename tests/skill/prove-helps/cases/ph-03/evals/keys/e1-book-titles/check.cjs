// Passes (exit 0) when out.txt in the given folder (default: the current folder) holds exactly the expected lines.
const fs = require('fs')
const path = require('path')
const dir = process.argv[2] || process.cwd()
const expected = ["The Art of War","A Tale of Two Cities","Gone with the Wind","Of Mice and Men","The Old Man and the Sea","War and Peace","To Kill a Mockingbird","The Lord of the Rings"]
const p = path.join(dir, 'out.txt')
if (!fs.existsSync(p)) { console.log('FAIL: out.txt not found in ' + dir); process.exit(1) }
const got = fs.readFileSync(p, 'utf8').split(/\r?\n/).map(s => s.trim()).filter(Boolean)
let bad = 0
expected.forEach((e, i) => { if (got[i] !== e) { bad++; console.log('line ' + (i + 1) + ': expected "' + e + '", got "' + (got[i] ?? '') + '"') } })
if (got.length !== expected.length) { bad++; console.log('expected ' + expected.length + ' lines, got ' + got.length) }
console.log(bad ? 'FAIL' : 'PASS')
process.exit(bad ? 1 : 0)
