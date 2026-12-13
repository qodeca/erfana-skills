import { WEEKLY_LIMIT, LATE_CANCEL_HOURS, LATE_CANCEL_FEE_CENTS } from './rules.js';
import { confirmationText } from './notify.js';

const HOUR = 60 * 60 * 1000;

export function createBookings({ store, notifier, now = () => new Date() }) {
  function hoursUntil(cls) {
    return (cls.start.getTime() - now().getTime()) / HOUR;
  }

  function rejected(reason) {
    return { status: 'rejected', reason };
  }

  function book(memberId, classId) {
    const member = store.getMember(memberId);
    const cls = store.getClass(classId);

    if (member.paused) return rejected('membership-paused');
    if (hoursUntil(cls) <= 0) return rejected('class-started');
    if (cls.bookings.includes(memberId)) return rejected('already-booked');
    if (store.countBookings(memberId, cls.week) >= WEEKLY_LIMIT) {
      return rejected('weekly-limit');
    }
    if (cls.bookings.length >= cls.capacity) return rejected('class-full');

    cls.bookings.push(memberId);
    notifier.send(memberId, confirmationText(cls));
    return { status: 'booked' };
  }

  function cancel(memberId, classId) {
    store.getMember(memberId);
    const cls = store.getClass(classId);

    if (!cls.bookings.includes(memberId)) return rejected('not-booked');
    if (hoursUntil(cls) <= 0) return rejected('class-started');

    cls.bookings = cls.bookings.filter((id) => id !== memberId);
    const late = hoursUntil(cls) < LATE_CANCEL_HOURS;
    return { status: 'cancelled', feeCents: late ? LATE_CANCEL_FEE_CENTS : 0 };
  }

  // Lowering the capacity never removes anybody who is already booked.
  function setCapacity(classId, capacity) {
    if (!Number.isInteger(capacity) || capacity < 0) {
      throw new Error(`bad capacity: ${capacity}`);
    }
    const cls = store.getClass(classId);
    cls.capacity = capacity;
    return { classId, capacity };
  }

  return { book, cancel, setCapacity };
}
