'use strict'

const applicants = [
  { id: 'A-301', name: 'Mara Quinn', age: 34, income: 52000, status: 'approved' },
  { id: 'A-302', name: 'Tom Hale', age: 18, income: 21000, status: 'Pending' },
  { id: 'A-303', name: 'Ines Duarte', age: 51, income: 0, status: 'declined' },
  { id: 'A-304', name: 'Leo Brandt', age: 27, income: 38000, status: 'APPROVED' },
  { id: 'A-305', name: 'Sun Park', age: 17, income: 9000, status: 'pending' }
]

function byStatus(status) {
  return applicants.filter(a => a.status.toLowerCase() === String(status).toLowerCase())
}

module.exports = { applicants, byStatus }
