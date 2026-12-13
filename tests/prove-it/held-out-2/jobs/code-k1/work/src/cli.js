#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { addEntries } from './entries.js';
import { drawFinals, scratch } from './finals.js';
import { heatSheet } from './heat-sheet.js';
import { newRecords } from './records.js';
import { report } from './report.js';
import { importResults } from './results.js';
import { changeMeet, loadMeet, undoChange } from './store.js';

const read = (file) => readFileSync(file, 'utf8');

const commands = {
  entries: {
    usage: '<meet> <csv>',
    run: (file, csv) => changeMeet(file, (meet) => `${addEntries(meet, read(csv))} entries added`),
  },
  heats: { usage: '<meet>', run: (file) => heatSheet(loadMeet(file)) },
  results: {
    usage: '<meet> <csv>',
    run: (file, csv) => changeMeet(file, (meet) => `${importResults(meet, read(csv))} results imported`),
  },
  scratch: {
    usage: '<meet> <event> <swimmer>',
    run: (file, event, swimmer) => changeMeet(file, (meet) => {
      scratch(meet, event, swimmer);
      return `swimmer ${swimmer} is out of the finals of event ${event}`;
    }),
  },
  finals: {
    usage: '<meet> <event>',
    run: (file, event) => changeMeet(file, (meet) => drawFinals(meet, event)
      .map(({ final, lanes }) => `Final ${final}: ${lanes.length} swimmers`)
      .join('\n')),
  },
  report: { usage: '<meet>', run: (file) => report(loadMeet(file)) },
  records: {
    usage: '<meet> <records>',
    run: (file, records) => newRecords(loadMeet(file), JSON.parse(read(records))),
  },
  undo: {
    usage: '<meet>',
    run: (file) => {
      undoChange(file);
      return 'the last change is undone';
    },
  },
};

const [name, ...args] = process.argv.slice(2);
const command = Object.hasOwn(commands, name ?? '') ? commands[name] : undefined;
if (!command || args.length !== command.usage.split(' ').length) {
  const usage = Object.entries(commands).map(([key, value]) => `  meet-desk ${key} ${value.usage}`);
  console.error(['usage:', ...usage].join('\n'));
  process.exitCode = 1;
} else {
  try {
    console.log(command.run(...args));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
