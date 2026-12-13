import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const path = (name) => fileURLToPath(new URL(`../${name}`, import.meta.url));
const race = (...args) => execFileSync(process.execPath, [path('bin/race.js'), ...args], { encoding: 'utf8' });

// The files in test/expected were printed by version 2.3.1.
test('the 2025 race: text report as before', () => {
  assert.equal(race('results', path('sample/2025')), readFileSync(path('test/expected/2025.txt'), 'utf8'));
});

test('the 2025 race: CSV as before', () => {
  assert.equal(race('results', path('sample/2025'), '--csv'), readFileSync(path('test/expected/2025.csv'), 'utf8'));
});
