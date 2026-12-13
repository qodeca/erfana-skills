import { parseDate } from './dates.js';
import { UserError } from './errors.js';

// Cards carry the id in capitals, but people type it in all sorts of ways.
export function findMember(data, id) {
  const wanted = id.toUpperCase();
  const member = data.members.find((m) => m.id === wanted);
  if (!member) throw new UserError(`unknown member: ${id}`);
  return member;
}

export function addMember(data, id, name, email, expires) {
  if (!/^M[0-9]+$/.test(id)) throw new UserError(`bad member id: ${id}`);
  if (data.members.some((m) => m.id === id)) throw new UserError(`member exists: ${id}`);
  const member = { id, name, email, expires: parseDate(expires) };
  data.members.push(member);
  return member;
}

export function checkMembership(member, today) {
  if (member.expires < today) {
    throw new UserError(`membership of ${member.id} ended on ${member.expires}`);
  }
}
