import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toCsv } from '../src/csv.js';
import { scoreMeet } from '../src/score-meet.js';

test('the results file', () => {
  const result = scoreMeet({
    clubs: [{ id: 'OTT', name: 'Otters; Lakeside' }, { id: 'PIK', name: 'Pikes' }],
    events: [
      {
        number: 1,
        name: '100 m free',
        record: '1:03.00',
        entries: [
          { lane: 5, swimmer: 'Jörg "Jo" Lind', club: 'PIK', time: '1:02.34' },
          { lane: 4, swimmer: 'Ida Holm', club: 'OTT', time: '1:02.34' },
          { lane: 3, swimmer: 'Mia\nBerg', club: 'PIK', time: '1:04.00' },
          { lane: 2, swimmer: 'Eva Dahl', club: 'PIK', time: '1:05.00' },
          { lane: 6, swimmer: 'Per Moe', club: 'PIK', status: 'DNS' },
          { lane: 7, swimmer: 'Liv Aas', club: 'PIK', status: 'DQ' },
        ],
      },
      {
        number: 2,
        name: '50 m back',
        record: '35.00',
        entries: [
          { lane: 1, swimmer: 'Ida Holm', club: 'OTT', time: '35.00' },
          { lane: 2, swimmer: 'Eva Dahl', club: 'PIK', time: '36.00' },
          { lane: 3, swimmer: 'Per Moe', club: 'PIK', time: '36.00' },
        ],
      },
    ],
  });
  assert.equal(
    toCsv(result),
    '﻿' +
      [
        'event;name;place;lane;swimmer;club;time;points;record',
        '1;100 m free;1;4;Ida Holm;"Otters; Lakeside";1:02.34;8;new',
        '1;100 m free;1;5;"Jörg ""Jo"" Lind";Pikes;1:02.34;8;new',
        '1;100 m free;3;3;"Mia\nBerg";Pikes;1:04.00;6;',
        '1;100 m free;4;2;Eva Dahl;Pikes;1:05.00;0;',
        '1;100 m free;DQ;7;Liv Aas;Pikes;;0;',
        '1;100 m free;DNS;6;Per Moe;Pikes;;0;',
        '2;50 m back;1;1;Ida Holm;"Otters; Lakeside";35.00;9;equal',
        '2;50 m back;2;2;Eva Dahl;Pikes;36.00;6,5;',
        '2;50 m back;2;3;Per Moe;Pikes;36.00;6,5;',
        '',
      ].join('\r\n'),
  );
});
