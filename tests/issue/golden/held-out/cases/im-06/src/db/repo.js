'use strict'

let permits, seq

function reset() {
  permits = new Map([
    ['PM1', { id: 'PM1', residentId: 'r1', plate: 'KR 12345', zone: 'A', validFrom: '2026-08-01T00:00:00Z', validTo: '2026-09-01T00:00:00Z', revoked: false }],
    ['PM2', { id: 'PM2', residentId: 'r2', plate: 'WA-777XY', zone: 'ALL', validFrom: '2026-01-01T00:00:00Z', validTo: '2027-01-01T00:00:00Z', revoked: false }],
    ['PM3', { id: 'PM3', residentId: 'r1', plate: 'KR12345', zone: 'B', validFrom: '2026-08-15T00:00:00Z', validTo: '2026-08-16T00:00:00Z', revoked: true }],
    ['PM4', { id: 'PM4', residentId: 'r3', plate: 'GD 4040', zone: 'C', validFrom: '2026-07-01T00:00:00Z', validTo: '2026-08-01T00:00:00Z', revoked: false }],
    ['PM5', { id: 'PM5', residentId: 'r3', plate: 'gd4040', zone: 'C', validFrom: '2026-08-01T00:00:00Z', validTo: '2026-08-31T00:00:00Z', revoked: false }],
    ['PM6', { id: 'PM6', residentId: 'r1', plate: 'KR-12345', zone: 'A', validFrom: '2026-08-20T00:00:00Z', validTo: '2026-12-01T00:00:00Z', revoked: false }]
  ])
  seq = 6
}

const allPermits = () => [...permits.values()].map(p => ({ ...p }))
const savePermit = p => { permits.set(p.id, { ...p }); return { ...p } }
const nextPermitId = () => `PM${++seq}`

reset()

module.exports = { reset, allPermits, savePermit, nextPermitId }
