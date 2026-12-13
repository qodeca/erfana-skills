import test from 'node:test';
import assert from 'node:assert/strict';
import { createLogger } from '../src/logger.js';

test('logger writes one JSON line', () => {
  const lines = [];
  createLogger((line) => lines.push(line)).warn('late', { id: 'e1' });
  assert.deepEqual(lines, ['{"level":"warn","message":"late","id":"e1"}\n']);
});
