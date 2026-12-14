const fs = require('fs')

const lines = fs.readFileSync(process.argv[2], 'utf8').trim().split('\n')
const header = lines[0].split(',')
const col = header.indexOf('amount')
let sum = 0
for (const line of lines.slice(1)) sum += Number(line.split(',')[col])
console.log(sum.toFixed(2))
