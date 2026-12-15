'use strict'

// Journal entries. Income is positive, costs are negative.
const entries = [
  { id: 101, date: '2026-09-02', account: '4000', description: 'Consulting August', amount: 4200 },
  { id: 102, date: '2026-09-05', account: '6000', description: 'Office rent September', amount: -1150 },
  { id: 103, date: '2026-09-18', account: '6200', description: 'Software licences', amount: -89.9 },
  { id: 104, date: '2026-10-01', account: '6000', description: 'Office rent October', amount: -1150 },
  { id: 105, date: '2026-10-03', account: '4000', description: 'Consulting September', amount: 3875.5 },
  { id: 106, date: '2026-10-03', account: '6300', description: 'Train tickets', amount: -64.2 },
  { id: 107, date: '2026-10-14', account: '4100', description: 'Workshop fee', amount: 1200 },
  { id: 108, date: '2026-10-21', account: '6200', description: 'Software licences', amount: -89.9 },
  { id: 109, date: '2026-10-28', account: '6400', description: 'Accountant', amount: -350 },
  { id: 110, date: '2026-11-04', account: '4000', description: 'Consulting October', amount: 5100 },
  { id: 111, date: '2026-11-05', account: '6000', description: 'Office rent November', amount: -1150 }
]

function entriesForMonth(month) {
  return entries.filter(e => e.date.slice(0, 6) === month)
}

module.exports = { entries, entriesForMonth }
