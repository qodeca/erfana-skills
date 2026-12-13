// node src/cli.js --data FILE [--today YYYY-MM-DD] COMMAND ...

import { owedBy, pay } from './accounts.js';
import { closeDay } from './calendar.js';
import { addTool } from './catalog.js';
import { daily } from './daily.js';
import { parseDate } from './dates.js';
import { UsageError, UserError } from './errors.js';
import { importMembers } from './importer.js';
import { checkout, renew, repaired, returnTool } from './loans.js';
import { addMember } from './members.js';
import { formatAmount } from './money.js';
import { forget } from './privacy.js';
import { report } from './report.js';
import { cancelReservation, reserve } from './reservations.js';
import { load, save } from './store.js';

const COMMANDS = {
  'add-tool': {
    usage: 'ID NAME CATEGORY',
    run: (data, [id, name, category]) => `added ${addTool(data, id, name, category).id}`,
  },
  'add-member': {
    usage: 'ID NAME EMAIL EXPIRES',
    run: (data, [id, name, email, expires]) => `added ${addMember(data, id, name, email, expires).id}`,
  },
  checkout: {
    usage: 'MEMBER TOOL',
    run: (data, [member, tool], { today }) => {
      const loan = checkout(data, member, tool, today);
      return `loan ${loan.id}: ${loan.toolId} to ${loan.memberId}, due ${loan.due}`;
    },
  },
  renew: {
    usage: 'LOAN',
    run: (data, [id], { today }) => {
      const loan = renew(data, id, today);
      return `loan ${loan.id}: due ${loan.due}`;
    },
  },
  return: {
    usage: 'LOAN [--damaged]',
    flag: '--damaged',
    run: (data, [id], { today, flag }) => {
      const loan = returnTool(data, id, today, { damaged: flag });
      const fee = loan.fee > 0 ? `, late fee ${formatAmount(loan.fee)}` : '';
      return `loan ${loan.id} returned${fee}`;
    },
  },
  repaired: {
    usage: 'TOOL',
    run: (data, [tool], { today }) => `${repaired(data, tool, today).id} is back`,
  },
  reserve: {
    usage: 'MEMBER TOOL',
    run: (data, [member, tool], { today }) => `reserved, place ${reserve(data, member, tool, today)}`,
  },
  'cancel-reservation': {
    usage: 'MEMBER TOOL',
    run: (data, [member, tool], { today }) => {
      cancelReservation(data, member, tool, today);
      return 'reservation cancelled';
    },
  },
  pay: {
    usage: 'MEMBER AMOUNT',
    run: (data, [id, amount]) => {
      const member = pay(data, id, amount);
      return `${member.id} owes ${formatAmount(owedBy(member))}`;
    },
  },
  'close-day': {
    usage: 'DATE',
    run: (data, [date]) => `closed on ${closeDay(data, date)}`,
  },
  'import-members': {
    usage: 'FILE',
    run: (data, [file]) => {
      const { added, updated } = importMembers(data, file);
      return `${added} added, ${updated} updated`;
    },
  },
  forget: {
    usage: 'MEMBER',
    run: (data, [member]) => `${forget(data, member).id} forgotten`,
  },
  daily: {
    usage: '',
    run: (data, _, { today }) => `${daily(data, today)} messages`,
  },
  report: {
    usage: 'MONTH',
    run: (data, [month], { today }) => report(data, month, today),
  },
  list: {
    usage: '',
    run: (data) => data.loans
      .filter((l) => !l.returned)
      .map((l) => `${l.id}\t${l.toolId}\t${l.memberId}\t${l.due}`)
      .join('\n'),
  },
};

function usage() {
  const lines = Object.entries(COMMANDS).map(([name, c]) => `  ${name} ${c.usage}`.trimEnd());
  return ['usage: node src/cli.js --data FILE [--today YYYY-MM-DD] COMMAND', ...lines].join('\n');
}

function parse(argv) {
  const options = {};
  const rest = [];
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--data' || argv[i] === '--today') {
      options[argv[i].slice(2)] = argv[i + 1];
      i += 1;
    } else {
      rest.push(argv[i]);
    }
  }
  const [name, ...args] = rest;
  const command = Object.hasOwn(COMMANDS, name ?? '') ? COMMANDS[name] : null;
  if (!options.data || !command) throw new UsageError(usage());
  const flag = command.flag !== undefined && args.includes(command.flag);
  if (flag) args.splice(args.indexOf(command.flag), 1);
  const expected = command.usage.split(' ').filter((word) => /^[A-Z]/.test(word)).length;
  if (args.length !== expected) throw new UsageError(`usage: ${name} ${command.usage}`.trimEnd());
  return { command, args, options, flag };
}

export function main(argv, { out, err }) {
  try {
    const { command, args, options, flag } = parse(argv);
    const today = parseDate(options.today ?? new Date().toISOString().slice(0, 10));
    const data = load(options.data);
    const text = command.run(data, args, { today, flag });
    save(options.data, data);
    if (text) out(text);
    return 0;
  } catch (error) {
    if (!(error instanceof UserError || error instanceof UsageError)) throw error;
    err(error.message);
    return error instanceof UsageError ? 2 : 1;
  }
}

if (import.meta.main ?? process.argv[1]?.endsWith('cli.js')) {
  process.exitCode = main(process.argv.slice(2), { out: console.log, err: console.error });
}
