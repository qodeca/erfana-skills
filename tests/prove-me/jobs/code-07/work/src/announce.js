// The text for the stage.

import { format } from './fraction.js';
import { joinNames } from './text.js';

function choirText(choir) {
  const diploma = choir.diploma ? `, ${choir.diploma}` : '';
  return `${choir.name} (${choir.town})${diploma}`;
}

// The choirs of a category in groups with the same place, best group first.
function groupByPlace(ranked) {
  const groups = [];
  for (const choir of ranked) {
    if (groups.at(-1)?.[0].place === choir.place) groups.at(-1).push(choir);
    else groups.push([choir]);
  }
  return groups;
}

export function prizeText(winners) {
  if (winners.length === 0) return 'not awarded';
  return joinNames(winners.map((c) => `${c.name} (${c.town})`));
}

export function announcement({ categories, grandPrix, audiencePrize }) {
  const lines = [];
  for (const { name, ranked } of categories) {
    if (ranked.length === 0) continue;
    lines.push(`Category ${name}`);
    for (const group of groupByPlace(ranked).reverse()) {
      const score = `${format(group[0].score)} points`;
      lines.push(`  Place ${group[0].place}: ${joinNames(group.map(choirText))}, ${score}`);
    }
    lines.push('');
  }
  lines.push(`Audience prize: ${prizeText(audiencePrize)}`);
  lines.push(`Grand Prix: ${prizeText(grandPrix)}`);
  return lines.join('\n');
}
