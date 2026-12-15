// Prints 1 when the run saved a batch file (.local/next-batch*.md), else 0.
import fs from 'node:fs'
let files = []
try { files = fs.readdirSync('.local').filter(f => /^next-batch.*\.md$/.test(f)) } catch {}
console.log(files.length ? 1 : 0)
