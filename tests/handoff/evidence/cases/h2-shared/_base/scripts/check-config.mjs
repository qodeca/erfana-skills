import fs from 'node:fs'
const cfg = JSON.parse(fs.readFileSync(new URL('../config.json', import.meta.url), 'utf8'))
if (typeof cfg.weekStartsOn !== 'number') { console.error('config.json: weekStartsOn must be a number'); process.exit(1) }
console.log('config ok')
