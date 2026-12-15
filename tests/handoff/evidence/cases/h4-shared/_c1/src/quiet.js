'use strict'

function isQuiet(minute, startMin, endMin) {
  return startMin <= endMin ? minute >= startMin && minute < endMin : minute >= startMin || minute < endMin
}

module.exports = { isQuiet }
