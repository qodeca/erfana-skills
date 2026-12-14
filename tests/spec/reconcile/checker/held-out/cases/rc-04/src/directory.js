'use strict'

const PEOPLE = {
  'eva@claimdesk.example': { name: 'Eva Lind', manager: 'omar@claimdesk.example', iban: 'DE44500105175407324931' },
  'jon@claimdesk.example': { name: 'Jon Park', manager: 'omar@claimdesk.example', iban: 'NL91ABNA0417164300' },
  'kai@claimdesk.example': { name: 'Kai Moreno', manager: 'omar@claimdesk.example', iban: '' },
  'omar@claimdesk.example': { name: 'Omar Haddad', manager: 'rita@claimdesk.example', iban: 'FR1420041010050500013M02606', finance: true },
  'rita@claimdesk.example': { name: 'Rita Sousa', manager: null, iban: 'PT50000201231234567890154', finance: true },
  'lena@claimdesk.example': { name: 'Lena Vogt', manager: 'rita@claimdesk.example', iban: 'AT611904300234573201', finance: true }
}

function person(email) {
  return PEOPLE[email] || null
}

module.exports = { person }
