import { ageOn, parseDate } from './dates.js';
import { UserError } from './errors.js';
import { MACHINE_AGE } from './settings.js';

export function findMember(data, id) {
  const member = data.members.find((m) => m.id === id);
  if (!member) throw new UserError(`unknown member: ${id}`);
  return member;
}

export function isMemberId(id) {
  return /^M[0-9]+$/.test(id);
}

export function addMember(data, id, name, email, expires) {
  if (!isMemberId(id)) throw new UserError(`bad member id: ${id}`);
  if (data.members.some((m) => m.id === id)) throw new UserError(`member exists: ${id}`);
  const member = { id, name, email, expires: parseDate(expires) };
  data.members.push(member);
  return member;
}

export function checkMembership(member, today) {
  if (member.forgotten) throw new UserError(`${member.id} is no longer a member`);
  if (member.expires < today) {
    throw new UserError(`membership of ${member.id} ended on ${member.expires}`);
  }
}

// Without a date of birth nobody gets a machine.
export function checkAge(member, tool, today) {
  if (tool.category !== 'machine') return;
  if (!member.born) throw new UserError(`date of birth of ${member.id} is not known`);
  if (ageOn(member.born, today) < MACHINE_AGE) {
    throw new UserError(`${member.id} is under ${MACHINE_AGE} and cannot borrow a machine`);
  }
}
