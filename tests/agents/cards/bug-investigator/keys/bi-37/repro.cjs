const { priceFor } = require('./src/price')
priceFor(1, 23)
process.exit(priceFor(12, 3) === 4.5 ? 0 : 1)
