// node src/cli.js check|results|announce FOLDER

import { realpathSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { announcement } from './announce.js';
import { loadFestival } from './load.js';
import { rankFestival } from './ranking.js';
import { writeResults } from './write.js';

const USAGE = `usage: node src/cli.js COMMAND FOLDER

  check     look for mistakes in the files
  results   write the results into FOLDER/out
  announce  print the text for the stage`;

const COMMANDS = {
  check: ({ choirs, judges }) => `no mistakes: ${choirs.size} choirs, ${judges.size} judges`,
  results: (festival, folder) => {
    const sheets = writeResults(folder, rankFestival(festival));
    return `results and ${sheets} sheets written to ${join(folder, 'out')}`;
  },
  announce: (festival) => announcement(rankFestival(festival)),
};

// Returns the exit code.
export function main(args, { out, err }) {
  const [command, folder] = args;
  if (args.length !== 2 || folder === '' || !Object.hasOwn(COMMANDS, command)) {
    err(USAGE);
    return 1;
  }
  const festival = loadFestival(folder);
  for (const note of festival.notes) err(`note: ${note}`);
  if (festival.mistakes.length > 0) {
    for (const mistake of festival.mistakes) err(mistake);
    return 2;
  }
  out(COMMANDS[command](festival, folder));
  return 0;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2), { out: console.log, err: console.error });
}
