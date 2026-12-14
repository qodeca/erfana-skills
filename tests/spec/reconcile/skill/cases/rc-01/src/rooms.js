'use strict'

const ROOMS = [
  { id: 'atlas', name: 'Atlas', capacity: 4, equipment: ['screen'] },
  { id: 'borealis', name: 'Borealis', capacity: 8, equipment: ['screen', 'projector'] },
  { id: 'cygnus', name: 'Cygnus', capacity: 14, equipment: ['projector', 'video'] },
  { id: 'dorado', name: 'Dorado, east wing', capacity: 30, equipment: ['projector', 'video', 'microphone'] }
]

function getRoom(id) {
  return ROOMS.find(r => r.id === id) || null
}

function listRooms({ minCapacity = 0, equipment } = {}) {
  return ROOMS.filter(r => r.capacity >= minCapacity && (!equipment || r.equipment.includes(equipment)))
}

module.exports = { getRoom, listRooms }
