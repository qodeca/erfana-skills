'use strict'

const fs = require('node:fs/promises')
const path = require('path')

async function loadConfig(dir) {
  let text
  try {
    text = await fs.readFile(path.join(dir, 'site.json'), 'utf8')
  } catch {
    throw new Error(`cannot read site.json in ${dir}`)
  }
  try {
    return { title: 'Untitled', baseUrl: '/', ...JSON.parse(text) }
  } catch (e) {
    throw new Error(`site.json is not valid JSON: ${e.message}`)
  }
}

module.exports = loadConfig
