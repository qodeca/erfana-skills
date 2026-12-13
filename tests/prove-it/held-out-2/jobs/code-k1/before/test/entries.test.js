import test from 'node:test';
import assert from 'node:assert/strict';
import { addEntries } from '../src/entries.js';
import { formatTime, parseTime } from '../src/time.js';

const HEADER = 'event,swimmer,name,club,ex,time\n';
const emptyMeet = () => ({
  name: 'Harbour Cup',
  events: [{ number: 1, name: '100 free women', finals: true }],
  swimmers: [],
  entries: [],
});

test('times are read and printed in hundredths', () => {
  assert.equal(parseTime('58.31'), 5831);
  assert.equal(parseTime('1:02.45'), 6245);
  assert.equal(parseTime('62.45'), 6245);
  assert.equal(parseTime('58.319'), 5831);
  for (const bad of ['58', '1:62.45', '1:2.45', '0.00', 'fast', '']) assert.equal(parseTime(bad), undefined);
  assert.equal(formatTime(6205), '1:02.05');
  assert.equal(formatTime(905), '9.05');
});

test('entries add swimmers once', () => {
  const meet = emptyMeet();
  meet.events.push({ number: 2, name: '50 free women', finals: false });
  const count = addEntries(meet, `${HEADER}1,12,"Kos, Ana",Delfin,,58.31\r\n2,12,"Kos, Ana",Delfin,,NT\r\n`);
  assert.equal(count, 2);
  assert.deepEqual(meet.swimmers, [{ number: 12, name: 'Kos, Ana', club: 'Delfin', exhibition: false }]);
  assert.deepEqual(meet.entries, [{ event: 1, swimmer: 12, time: 5831 }, { event: 2, swimmer: 12, time: null }]);
});

test('a bad entry names its line', () => {
  const row = '1,12,Ana Kos,Delfin,,58.31\n';
  assert.throws(() => addEntries(emptyMeet(), `${HEADER}7,12,Ana Kos,Delfin,,58.31`), /line 2: unknown event 7/);
  assert.throws(() => addEntries(emptyMeet(), `${HEADER}${row}${row}`), /line 3: Ana Kos is already entered/);
  assert.throws(() => addEntries(emptyMeet(), `${HEADER}1,12,Ana Kos,Delfin,,quick`), /line 2: bad time quick/);
});
