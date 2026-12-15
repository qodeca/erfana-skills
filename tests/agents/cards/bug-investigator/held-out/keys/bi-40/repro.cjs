const { updateFor } = require('./src/version')
const R = require('./data/releases.json')
process.exit(updateFor('1.9.2', R) === '1.10.0' && updateFor('1.10.0', R) === null && updateFor('1.10.0', R, 'beta') === '1.11.0-beta.1' ? 0 : 1)
