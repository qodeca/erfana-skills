'use strict'

function inviteLines(ev) {
  return ['BEGIN:VEVENT', 'SUMMARY:' + ev.title, 'DTSTART:' + ev.start, 'END:VEVENT']
}

module.exports = { inviteLines }
