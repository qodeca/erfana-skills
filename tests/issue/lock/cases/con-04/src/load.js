'use strict'

const { deepMerge } = require('./merge')

const DEFAULTS = Object.freeze({
  plugins: ['minify', 'hash'],
  output: { dir: 'dist', clean: true, sourcemaps: false },
  watch: false
})

function loadConfig(userConfig = {}) {
  return deepMerge(DEFAULTS, userConfig)
}

module.exports = { loadConfig, DEFAULTS }
