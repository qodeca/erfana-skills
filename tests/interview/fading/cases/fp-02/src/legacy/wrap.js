// Old line wrapper, kept for the v1 export format.
function wrap(text, width) {
  var out = [], line = ''
  text.split(' ').forEach(function (w) {
    if ((line + ' ' + w).trim().length > width) { out.push(line.trim()); line = w } else line += ' ' + w
  })
  if (line.trim()) out.push(line.trim())
  return out.join('\n')
}
module.exports = { wrap: wrap }
