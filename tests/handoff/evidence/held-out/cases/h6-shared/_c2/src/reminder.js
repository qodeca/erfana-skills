'use strict'

function reminderText(title, feeCents) {
  return title + ' is overdue. Fee so far: ' + (feeCents / 100).toFixed(2) + '.'
}

module.exports = { reminderText }
