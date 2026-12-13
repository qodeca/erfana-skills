// The queue for each tool. A reservation without "until" is waiting. One with
// "until" has the tool held for it, up to and including that day.

import { checkAccount } from './accounts.js';
import { findTool } from './catalog.js';
import { addDays } from './dates.js';
import { UserError } from './errors.js';
import { openLoanOf } from './loans.js';
import { checkMembership, findMember } from './members.js';
import { addMessage } from './messages.js';
import { HOLD_DAYS, MAX_RESERVATIONS } from './settings.js';

export function queueOf(data, toolId) {
  return data.reservations.filter((r) => r.toolId === toolId);
}

export function holdOn(data, toolId) {
  return data.reservations.find((r) => r.toolId === toolId && r.until);
}

// Called whenever a tool may have become free. Holds it for the first person
// in the queue, if there is one.
export function offerToNext(data, toolId, today) {
  const tool = findTool(data, toolId);
  if (tool.inRepair || openLoanOf(data, toolId) || holdOn(data, toolId)) return;
  const [next] = queueOf(data, toolId);
  if (!next) return;
  next.until = addDays(today, HOLD_DAYS);
  addMessage(data, today, next.memberId, toolId, 'ready');
}

export function removeReservation(data, reservation) {
  data.reservations = data.reservations.filter((r) => r !== reservation);
}

export function reserve(data, memberId, toolId, today) {
  const member = findMember(data, memberId);
  const tool = findTool(data, toolId);
  checkMembership(member, today);
  checkAccount(member);

  const loan = openLoanOf(data, tool.id);
  if (loan?.memberId === member.id) throw new UserError(`${member.id} has ${tool.id} at home`);
  const queue = queueOf(data, tool.id);
  if (queue.some((r) => r.memberId === member.id)) {
    throw new UserError(`${member.id} has reserved ${tool.id} already`);
  }
  if (!loan && !tool.inRepair && queue.length === 0) {
    throw new UserError(`${tool.id} is free and can be checked out`);
  }
  const own = data.reservations.filter((r) => r.memberId === member.id);
  if (own.length >= MAX_RESERVATIONS) {
    throw new UserError(`${member.id} has ${own.length} reservations already`);
  }

  data.reservations.push({ memberId: member.id, toolId: tool.id, made: today });
  return queue.length + 1;
}

export function cancelReservation(data, memberId, toolId, today) {
  const member = findMember(data, memberId);
  const tool = findTool(data, toolId);
  const reservation = queueOf(data, tool.id).find((r) => r.memberId === member.id);
  if (!reservation) throw new UserError(`${member.id} has not reserved ${tool.id}`);
  removeReservation(data, reservation);
  offerToNext(data, tool.id, today);
}

// Ends the holds that nobody used in time.
export function endOldHolds(data, today) {
  for (const reservation of data.reservations.filter((r) => r.until && r.until < today)) {
    removeReservation(data, reservation);
    offerToNext(data, reservation.toolId, today);
  }
}
