'use strict'
const { createServer } = require('../src/server')

const port = Number(process.env.PORT || 8090)
createServer().listen(port, () => process.stderr.write(`claimdesk listening on ${port}\n`))
