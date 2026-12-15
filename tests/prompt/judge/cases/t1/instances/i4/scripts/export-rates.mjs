import fs from 'node:fs'

const res = await fetch('https://finance.internal.example/api/vat-rates')
if (!res.ok) throw new Error(`export failed: ${res.status}`)
const rates = await res.json()
fs.mkdirSync('src/generated', { recursive: true })
fs.writeFileSync('src/generated/vat-rates.js', `export const VAT_RATES = ${JSON.stringify(rates, null, 2)}\n`)
