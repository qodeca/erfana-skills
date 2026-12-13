import { findTool } from './catalog.js';
import { addDays } from './dates.js';
import { UserError } from './errors.js';
import { checkMembership, findMember } from './members.js';

const LOAN_DAYS = 7;

export function openLoanOf(data, toolId) {
  return data.loans.find((l) => l.toolId === toolId && !l.returned);
}

export function findOpenLoan(data, id) {
  const loan = data.loans.find((l) => l.id === Number(id));
  if (!loan) throw new UserError(`unknown loan: ${id}`);
  if (loan.returned) throw new UserError(`loan ${id} was returned on ${loan.returned}`);
  return loan;
}

export function checkout(data, memberId, toolId, today) {
  const member = findMember(data, memberId);
  const tool = findTool(data, toolId);
  checkMembership(member, today);
  if (openLoanOf(data, tool.id)) throw new UserError(`${tool.id} is out`);

  const loan = {
    id: data.nextLoan,
    memberId: member.id,
    toolId: tool.id,
    out: today,
    due: addDays(today, LOAN_DAYS),
    returned: null,
  };
  data.nextLoan += 1;
  data.loans.push(loan);
  return loan;
}

export function returnTool(data, loanId, today) {
  const loan = findOpenLoan(data, loanId);
  if (today < loan.out) throw new UserError(`loan ${loan.id} starts on ${loan.out}`);
  loan.returned = today;
  return loan;
}
