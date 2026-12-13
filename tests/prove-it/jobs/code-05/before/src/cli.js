// node src/cli.js --data FILE [--today YYYY-MM-DD] COMMAND ...

import { addTool } from './catalog.js';
import { parseDate } from './dates.js';
import { UsageError, UserError } from './errors.js';
import { checkout, returnTool } from './loans.js';
import { addMember } from './members.js';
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
  return: {
    usage: 'LOAN',
    run: (data, [id], { today }) => `loan ${returnTool(data, id, today).id} returned`,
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
  const expected = command.usage === '' ? 0 : command.usage.split(' ').length;
  if (args.length !== expected) throw new UsageError(`usage: ${name} ${command.usage}`.trimEnd());
  return { command, args, options };
}

export function main(argv, { out, err }) {
  try {
    const { command, args, options } = parse(argv);
    const today = parseDate(options.today ?? new Date().toISOString().slice(0, 10));
    const data = load(options.data);
    const text = command.run(data, args, { today });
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
