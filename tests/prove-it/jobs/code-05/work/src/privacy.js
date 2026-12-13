// Deletes the personal data of people who leave.

import { owedBy } from './accounts.js';
import { UserError } from './errors.js';
import { openLoansBy } from './loans.js';
import { findMember } from './members.js';
import { removeMessagesTo } from './messages.js';
import { formatAmount } from './money.js';

export function forget(data, memberId) {
  const member = findMember(data, memberId);
  if (openLoansBy(data, member.id).length > 0) {
    throw new UserError(`${member.id} still has tools at home`);
  }
  if (owedBy(member) > 0) {
    throw new UserError(`${member.id} still owes ${formatAmount(owedBy(member))}`);
  }
  data.reservations = data.reservations.filter((r) => r.memberId !== member.id);
  removeMessagesTo(data, member.id);
  delete member.name;
  delete member.email;
  delete member.born;
  member.forgotten = true;
  return member;
}
