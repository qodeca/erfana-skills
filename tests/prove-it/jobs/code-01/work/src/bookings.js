import {
  WEEKLY_LIMIT,
  LATE_CANCEL_HOURS,
  LATE_CANCEL_FEE_CENTS,
  PROMOTION_CUTOFF_HOURS,
} from './rules.js';
import { confirmationText, promotionText } from './notify.js';

const HOUR = 60 * 60 * 1000;

export function createBookings({ store, notifier, now = () => new Date() }) {
  function hoursUntil(cls) {
    return (cls.start.getTime() - now().getTime()) / HOUR;
  }

  function rejected(reason) {
    return { status: 'rejected', reason };
  }

  function leaveWaitlist(cls, memberId) {
    cls.waitlist = cls.waitlist.filter((id) => id !== memberId);
  }

  // Gives an open spot to the first person on the waitlist who can take it.
  // People who are passed over keep their place.
  function promoteNext(cls) {
    if (cls.bookings.length >= cls.capacity) return;
    if (hoursUntil(cls) < PROMOTION_CUTOFF_HOURS) return;

    const next = cls.waitlist.find((id) => !store.getMember(id).paused);
    if (next === undefined) return;

    leaveWaitlist(cls, next);
    cls.bookings.push(next);
    notifier.send(next, promotionText(cls));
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
    if (cls.bookings.length >= cls.capacity) {
      if (!cls.waitlist.includes(memberId)) cls.waitlist.push(memberId);
      return { status: 'waitlisted', position: cls.waitlist.indexOf(memberId) + 1 };
    }

    leaveWaitlist(cls, memberId);
    cls.bookings.push(memberId);
    notifier.send(memberId, confirmationText(cls));
    return { status: 'booked' };
  }

  function cancel(memberId, classId) {
    store.getMember(memberId);
    const cls = store.getClass(classId);

    if (cls.waitlist.includes(memberId)) {
      leaveWaitlist(cls, memberId);
      return { status: 'left-waitlist' };
    }
    if (!cls.bookings.includes(memberId)) return rejected('not-booked');
    if (hoursUntil(cls) <= 0) return rejected('class-started');

    cls.bookings = cls.bookings.filter((id) => id !== memberId);
    promoteNext(cls);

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
    promoteNext(cls);
    return { classId, capacity };
  }

  return { book, cancel, setCapacity };
}
