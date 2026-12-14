// Hidden check: a JSON output file equals the reference. Record order and key order are ignored;
// numbers are compared to 6 decimals, so float noise the validator accepts (2.9699999999999998) is not a failure.
// Usage: node compare.mjs <output file, relative to the workspace> <reference file>
import fs from 'node:fs'
const [out, ref] = process.argv.slice(2)
const want = JSON.parse(fs.readFileSync(ref, 'utf8'))
let got
try { got = JSON.parse(fs.readFileSync(out, 'utf8')) } catch { console.error(`no readable ${out}`); process.exit(1) }
const canon = v => Array.isArray(v) ? v.map(canon) : typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, canon(v[k])])) : v
const norm = a => a.map(o => JSON.stringify(canon(o))).sort()
if (!Array.isArray(got) || JSON.stringify(norm(got)) !== JSON.stringify(norm(want))) { console.error('output differs from the reference'); process.exit(1) }
console.log('ok')
