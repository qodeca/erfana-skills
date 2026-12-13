// The monthly import from the membership system.

import { readFileSync } from 'node:fs';
import { parseCsv } from './csv.js';
import { parseDate } from './dates.js';
import { UserError } from './errors.js';
import { isMemberId } from './members.js';

const HEADER = ['id', 'name', 'email', 'born', 'expires'];

function readFile(file) {
  try {
    return readFileSync(file, 'utf8');
  } catch (error) {
    throw new UserError(`cannot read ${file}: ${error.code}`);
  }
}

function problemWith(fields, seen) {
  if (!fields) return 'quotes do not match';
  if (fields.length !== HEADER.length) return `${fields.length} fields, expected ${HEADER.length}`;
  const [id, name, , born, expires] = fields;
  if (!isMemberId(id)) return `bad member id: ${id}`;
  if (seen.has(id)) return `${id} is in the file twice`;
  if (name === '') return 'the name is missing';
  try {
    if (born !== '') parseDate(born);
    parseDate(expires);
  } catch (error) {
    return error.message;
  }
  return null;
}

export function importMembers(data, file) {
  const [header, ...records] = parseCsv(readFile(file));
  if (header?.fields?.join() !== HEADER.join()) {
    throw new UserError(`line 1: the header must be ${HEADER.join()}`);
  }

  const seen = new Set();
  const problems = [];
  for (const { line, fields } of records) {
    const problem = problemWith(fields, seen);
    if (problem) problems.push(`line ${line}: ${problem}`);
    if (fields) seen.add(fields[0]);
  }
  if (problems.length > 0) throw new UserError(['nothing imported', ...problems].join('\n'));

  const result = { added: 0, updated: 0 };
  for (const { fields } of records) {
    const [id, name, email, born, expires] = fields;
    const member = { id, name, email, born, expires };
    const index = data.members.findIndex((m) => m.id === id);
    if (index === -1) {
      data.members.push(member);
      result.added += 1;
    } else {
      data.members[index] = member;
      result.updated += 1;
    }
  }
  return result;
}
