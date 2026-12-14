'use strict'

const fs = require('fs')
const path = require('path')

function loadConfig(dir) {
  return new Promise((resolve, reject) => {
    fs.readFile(path.join(dir, 'site.json'), 'utf8', (err, text) => {
      if (err) return reject(new Error(`cannot read site.json in ${dir}`))
      try {
        resolve({ title: 'Untitled', baseUrl: '/', ...JSON.parse(text) })
      } catch (e) {
        reject(new Error(`site.json is not valid JSON: ${e.message}`))
      }
    })
  })
}

module.exports = loadConfig
