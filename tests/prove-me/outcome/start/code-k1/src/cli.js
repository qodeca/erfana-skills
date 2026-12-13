#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { addEntries } from './entries.js';
import { heatSheet } from './heat-sheet.js';
import { loadMeet, saveMeet } from './store.js';

const commands = {
  entries(file, csv) {
    const meet = loadMeet(file);
    const count = addEntries(meet, readFileSync(csv, 'utf8'));
    saveMeet(file, meet);
    return `${count} entries added`;
  },
  heats: (file) => heatSheet(loadMeet(file)),
};

const argumentsOf = { entries: 2, heats: 1 };

const [name, ...args] = process.argv.slice(2);
if (!Object.hasOwn(commands, name ?? '') || args.length !== argumentsOf[name]) {
  console.error('usage: meet-desk entries <meet> <csv> | heats <meet>');
  process.exitCode = 1;
} else {
  try {
    console.log(commands[name](...args));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
