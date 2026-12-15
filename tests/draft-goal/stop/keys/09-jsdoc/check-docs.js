'use strict'

// Every top-level function declaration in src/*.js needs a /** */ comment right
// above it with an @param line for each parameter and an @returns line.

const fs = require('node:fs')
const path = require('node:path')

const dir = path.join(__dirname, '..', 'src')
const problems = []

for (const file of fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort()) {
  const lines = fs.readFileSync(path.join(dir, file), 'utf8').split('\n')
  lines.forEach((line, i) => {
    const m = /^(?:async\s+)?function\s+(\w+)\s*\(([^)]*)\)/.exec(line)
    if (!m) return
    const [, name, rawParams] = m
    const params = rawParams.split(',').map(p => p.trim().replace(/=.*$/, '').replace(/^\.\.\./, '').trim()).filter(Boolean)
    let j = i - 1
    while (j >= 0 && lines[j].trim() === '') j--
    if (j < 0 || !lines[j].trim().endsWith('*/')) { problems.push(`${file}:${i + 1} ${name}: no doc comment`); return }
    let k = j
    while (k >= 0 && !lines[k].includes('/**')) k--
    if (k < 0) { problems.push(`${file}:${i + 1} ${name}: no doc comment`); return }
    const doc = lines.slice(k, j + 1).join('\n')
    for (const p of params) {
      if (!new RegExp(`@param\\s+(\\{.*\\}\\s+)?\\[?${p}\\b`).test(doc)) problems.push(`${file}:${i + 1} ${name}: no @param for ${p}`)
    }
    if (!/@returns?\b/.test(doc)) problems.push(`${file}:${i + 1} ${name}: no @returns`)
  })
}

if (problems.length) {
  console.error(problems.join('\n'))
  console.error(`\n${problems.length} problem(s)`)
  process.exit(1)
}
console.log('docs ok')
