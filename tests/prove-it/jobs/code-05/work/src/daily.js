// The job that runs every morning.

import { addDays, daysBetween } from './dates.js';
import { addMessage } from './messages.js';
import { endOldHolds } from './reservations.js';
import { OVERDUE_REMINDERS } from './settings.js';

function reminderFor(loan, today) {
  if (loan.due === addDays(today, 1)) return 'due-tomorrow';
  if (OVERDUE_REMINDERS.includes(daysBetween(loan.due, today))) return 'overdue';
  return null;
}

export function daily(data, today) {
  const before = data.messages.length;
  endOldHolds(data, today);

  // The second run of a day sends no reminders again.
  if (data.remindersSent !== today) {
    for (const loan of data.loans.filter((l) => !l.returned)) {
      const kind = reminderFor(loan, today);
      if (kind) addMessage(data, today, loan.memberId, loan.toolId, kind);
    }
    data.remindersSent = today;
  }
  return data.messages.length - before;
}
