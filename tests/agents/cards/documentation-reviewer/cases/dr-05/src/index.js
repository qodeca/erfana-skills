'use strict'

const fs = require('node:fs')
const path = require('node:path')

const LINK = /\[[^\]]*\]\(([^)\s#]+)(#[^)\s]*)?\)/g

function* markdownFiles(target) {
  const st = fs.statSync(target)
  if (st.isFile()) { if (target.endsWith('.md')) yield target; return }
  for (const e of fs.readdirSync(target, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name.startsWith('.')) continue
    yield* markdownFiles(path.join(target, e.name))
  }
}

function checkFile(file) {
  const broken = []
  const lines = fs.readFileSync(file, 'utf8').split('\n')
  lines.forEach((line, i) => {
    for (const m of line.matchAll(LINK)) {
      const href = m[1]
      if (/^[a-z]+:/i.test(href)) continue
      if (!fs.existsSync(path.resolve(path.dirname(file), href))) broken.push({ file, line: i + 1, href })
    }
  })
  return broken
}

module.exports = { markdownFiles, checkFile }
