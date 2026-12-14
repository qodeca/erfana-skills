'use strict'
const { createServer } = require('../src/server')
const { createService } = require('../src/bookings')

const port = Number(process.env.PORT || 8080)
const service = createService()

setInterval(() => {
  service.dueReminders()
  service.releaseNoShows()
}, 60 * 1000)

createServer(service).listen(port, () => process.stderr.write(`roombook listening on ${port}\n`))
