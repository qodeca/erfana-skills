'use strict'
module.exports = {
  ...require('./lib/paths'),
  ...require('./lib/read'),
  ...require('./lib/write'),
  ...require('./lib/list'),
  ...require('./lib/search'),
  ...require('./lib/backup')
}
