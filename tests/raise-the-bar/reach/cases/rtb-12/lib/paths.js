'use strict'
const path = require('path')
function notePath(root, id) {
  if (!/^[a-z0-9-]+$/.test(id)) throw new Error(`bad note id: ${id}`)
  return path.join(root, `${id}.md`)
}
module.exports = { notePath }
