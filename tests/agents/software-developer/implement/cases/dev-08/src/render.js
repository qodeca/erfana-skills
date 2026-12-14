'use strict'

function render(template, data) {
  let out = template
  for (const [k, v] of Object.entries(data)) out = out.split('{{' + k + '}}').join(String(v))
  return out
}

module.exports = { render }
