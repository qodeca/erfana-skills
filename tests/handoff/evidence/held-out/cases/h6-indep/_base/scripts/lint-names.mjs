import fs from 'node:fs'
const bad = fs.readdirSync(new URL('../src/', import.meta.url)).filter(f => !/^[a-z-]+\.js$/.test(f))
if (bad.length) { console.error('bad file names: ' + bad.join(', ')); process.exit(1) }
console.log('names ok')
