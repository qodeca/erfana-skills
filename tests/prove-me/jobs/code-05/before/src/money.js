// Amounts are whole cents everywhere in the program.

import { UserError } from './errors.js';

export function parseAmount(text) {
  const match = /^([0-9]{1,6})(?:\.([0-9]{1,2}))?$/.exec(text ?? '');
  if (!match) throw new UserError(`not an amount: ${text}`);
  return Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'));
}

export function formatAmount(cents) {
  return (cents / 100).toFixed(2);
}
