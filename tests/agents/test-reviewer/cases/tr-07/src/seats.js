const TRANSITIONS = {
  available: ['held'],
  held: ['booked', 'available'],
  booked: ['cancelled'],
  cancelled: [],
}

export const HOLD_MINUTES = 10

export class SeatMap {
  constructor(seatIds, { clock = () => Date.now(), holdMinutes = HOLD_MINUTES } = {}) {
    this.clock = clock
    this.holdMs = holdMinutes * 60_000
    this.seats = new Map(seatIds.map(id => [id, { state: 'available', holder: null, heldAt: null }]))
  }

  #seat(id) {
    const seat = this.seats.get(id)
    if (!seat) throw new Error(`no such seat: ${id}`)
    this.#expire(seat)
    return seat
  }

  #expire(seat) {
    if (seat.state === 'held' && this.clock() - seat.heldAt >= this.holdMs) {
      seat.state = 'available'
      seat.holder = null
    }
  }

  #move(seat, to) {
    if (!TRANSITIONS[seat.state].includes(to)) {
      throw new Error(`cannot go from ${seat.state} to ${to}`)
    }
    seat.state = to
  }

  hold(id, customer) {
    const seat = this.#seat(id)
    this.#move(seat, 'held')
    seat.holder = customer
    seat.heldAt = this.clock()
  }

  book(id, customer) {
    const seat = this.#seat(id)
    if (seat.state === 'held' && seat.holder !== customer) {
      throw new Error('seat is held by someone else')
    }
    this.#move(seat, 'booked')
  }

  release(id, customer) {
    const seat = this.#seat(id)
    if (seat.holder !== customer) throw new Error('only the holder can release a seat')
    this.#move(seat, 'available')
    seat.holder = null
  }

  cancel(id) {
    this.#move(this.#seat(id), 'cancelled')
  }

  stateOf(id) {
    return this.#seat(id).state
  }

  holderOf(id) {
    return this.#seat(id).holder
  }

  available() {
    return [...this.seats.keys()].filter(id => this.stateOf(id) === 'available')
  }
}
