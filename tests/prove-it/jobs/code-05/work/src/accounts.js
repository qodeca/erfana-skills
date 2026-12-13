// What members owe, and the fees for late returns.

import { openDaysAfter } from './calendar.js';
import { UserError } from './errors.js';
import { findMember } from './members.js';
import { formatAmount, parseAmount } from './money.js';
import { BLOCKED_FROM, LATE_FEE, MAX_LATE_FEE, forCategory } from './settings.js';

export function owedBy(member) {
  return member.owed ?? 0;
}

export function checkAccount(member) {
  if (owedBy(member) >= BLOCKED_FROM) {
    throw new UserError(`${member.id} owes ${formatAmount(owedBy(member))} and has to pay first`);
  }
}

export function lateFee(data, loan, tool, returned) {
  const days = openDaysAfter(data, loan.due, returned);
  return Math.min(days * forCategory(LATE_FEE, tool), MAX_LATE_FEE);
}

export function charge(member, cents) {
  member.owed = owedBy(member) + cents;
}

export function pay(data, memberId, amount) {
  const member = findMember(data, memberId);
  const cents = parseAmount(amount);
  if (cents === 0) throw new UserError('a payment must be more than 0.00');
  if (cents > owedBy(member)) {
    throw new UserError(`${member.id} owes only ${formatAmount(owedBy(member))}`);
  }
  member.owed = owedBy(member) - cents;
  return member;
}
