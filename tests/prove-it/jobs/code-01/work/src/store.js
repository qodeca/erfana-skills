// In-memory store. The web app loads it from the database on start.

export function createStore({ members = [], classes = [] } = {}) {
  const memberMap = new Map();
  const classMap = new Map();

  for (const m of members) {
    memberMap.set(m.id, { paused: false, ...m });
  }
  for (const c of classes) {
    // start is a Date; week is the club's week label, such as "2026-W03".
    classMap.set(c.id, { bookings: [], waitlist: [], ...c });
  }

  return {
    getMember(id) {
      const member = memberMap.get(id);
      if (!member) throw new Error(`unknown member: ${id}`);
      return member;
    },
    getClass(id) {
      const cls = classMap.get(id);
      if (!cls) throw new Error(`unknown class: ${id}`);
      return cls;
    },
    countBookings(memberId, week) {
      let count = 0;
      for (const cls of classMap.values()) {
        if (cls.week === week && cls.bookings.includes(memberId)) count += 1;
      }
      return count;
    },
  };
}
