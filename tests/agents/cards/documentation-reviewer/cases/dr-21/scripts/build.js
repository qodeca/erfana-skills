'use strict'
const fs = require('node:fs')

fs.mkdirSync('dist', { recursive: true })
for (const f of ['parser.js', 'writer.js']) fs.copyFileSync(`src/${f}`, `dist/${f}`)
console.log('dist/ ready')
