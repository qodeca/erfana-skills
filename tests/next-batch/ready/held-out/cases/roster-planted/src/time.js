'use strict'

function toMinutes(hhmm) {
  const m = /^(\d\d):(\d\d)$/.exec(hhmm)
  return m ? Number(m[1]) * 60 + Number(m[2]) : NaN
}

module.exports = { toMinutes }
