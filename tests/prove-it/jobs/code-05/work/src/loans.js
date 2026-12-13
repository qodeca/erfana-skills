import { charge, checkAccount, lateFee } from './accounts.js';
import { findTool } from './catalog.js';
import { addDays } from './dates.js';
import { UserError } from './errors.js';
import { checkAge, checkMembership, findMember } from './members.js';
import { holdOn, offerToNext, queueOf, removeReservation } from './reservations.js';
import { LOAN_DAYS, MAX_RENEWALS, MAX_TOOLS_AT_HOME, forCategory } from './settings.js';

export function openLoanOf(data, toolId) {
  return data.loans.find((l) => l.toolId === toolId && !l.returned);
}

export function openLoansBy(data, memberId) {
  return data.loans.filter((l) => l.memberId === memberId && !l.returned);
}

export function findOpenLoan(data, id) {
  const loan = data.loans.find((l) => l.id === Number(id));
  if (!loan) throw new UserError(`unknown loan: ${id}`);
  if (loan.returned) throw new UserError(`loan ${id} was returned on ${loan.returned}`);
  return loan;
}

// A due date is never later than the last day of the membership.
function notAfterMembership(date, member) {
  return date < member.expires ? date : member.expires;
}

export function checkout(data, memberId, toolId, today) {
  const member = findMember(data, memberId);
  const tool = findTool(data, toolId);
  checkMembership(member, today);
  checkAccount(member);
  checkAge(member, tool, today);
  if (openLoanOf(data, tool.id)) throw new UserError(`${tool.id} is out`);
  if (tool.inRepair) throw new UserError(`${tool.id} is in repair`);
  const hold = holdOn(data, tool.id);
  if (hold && hold.memberId !== member.id) {
    throw new UserError(`${tool.id} is held for ${hold.memberId} until ${hold.until}`);
  }
  if (openLoansBy(data, member.id).length >= MAX_TOOLS_AT_HOME) {
    throw new UserError(`${member.id} has ${MAX_TOOLS_AT_HOME} tools at home`);
  }

  const loan = {
    id: data.nextLoan,
    memberId: member.id,
    toolId: tool.id,
    out: today,
    due: notAfterMembership(addDays(today, forCategory(LOAN_DAYS, tool)), member),
    returned: null,
    renewals: 0,
  };
  data.nextLoan += 1;
  data.loans.push(loan);
  if (hold) removeReservation(data, hold);
  return loan;
}

export function renew(data, loanId, today) {
  const loan = findOpenLoan(data, loanId);
  const member = findMember(data, loan.memberId);
  checkAccount(member);
  if (today > loan.due) throw new UserError(`loan ${loan.id} is overdue since ${loan.due}`);
  if (loan.renewals >= MAX_RENEWALS) {
    throw new UserError(`loan ${loan.id} was renewed ${MAX_RENEWALS} times already`);
  }
  if (queueOf(data, loan.toolId).length > 0) {
    throw new UserError(`somebody has reserved ${loan.toolId}`);
  }
  const due = notAfterMembership(addDays(loan.due, LOAN_DAYS.default), member);
  if (due <= loan.due) throw new UserError(`membership of ${member.id} ends on ${member.expires}`);

  loan.due = due;
  loan.renewals += 1;
  return loan;
}

export function returnTool(data, loanId, today, { damaged = false } = {}) {
  const loan = findOpenLoan(data, loanId);
  if (today < loan.out) throw new UserError(`loan ${loan.id} starts on ${loan.out}`);
  const tool = findTool(data, loan.toolId);
  loan.returned = today;
  loan.fee = lateFee(data, loan, tool, today);
  charge(findMember(data, loan.memberId), loan.fee);
  if (damaged) tool.inRepair = true;
  offerToNext(data, tool.id, today);
  return loan;
}

export function repaired(data, toolId, today) {
  const tool = findTool(data, toolId);
  if (!tool.inRepair) throw new UserError(`${tool.id} is not in repair`);
  delete tool.inRepair;
  offerToNext(data, tool.id, today);
  return tool;
}
