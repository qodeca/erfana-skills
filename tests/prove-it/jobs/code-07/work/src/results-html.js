// out/results.html, one page without other files.

import { prizeText } from './announce.js';
import { format } from './fraction.js';

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (character) => ENTITIES[character]);
}

const STYLE = `
    body { font-family: sans-serif; max-width: 50rem; margin: 2rem auto; padding: 0 1rem; }
    table { border-collapse: collapse; width: 100%; }
    th, td { border-bottom: 1px solid #ccc; padding: 0.4rem; text-align: left; }`;

function row(cells, tag) {
  return `      <tr>${cells.map((cell) => `<${tag}>${escapeHtml(cell)}</${tag}>`).join('')}</tr>`;
}

function categoryTable({ name, ranked }) {
  return [
    `  <h2>${escapeHtml(name[0].toUpperCase() + name.slice(1))}</h2>`,
    '  <table>',
    '    <thead>',
    row(['Place', 'Choir', 'Town', 'Score', 'Diploma'], 'th'),
    '    </thead>',
    '    <tbody>',
    ...ranked.map((c) => row([c.place, c.name, c.town, format(c.score), c.diploma ?? ''], 'td')),
    '    </tbody>',
    '  </table>',
  ].join('\n');
}

export function resultsHtml({ categories, grandPrix, audiencePrize }) {
  return `${[
    '<!DOCTYPE html>',
    '<html lang="en">',
    '<head>',
    '  <meta charset="utf-8">',
    '  <meta name="viewport" content="width=device-width, initial-scale=1">',
    '  <title>Lydvik Choir Festival: results</title>',
    `  <style>${STYLE}\n  </style>`,
    '</head>',
    '<body>',
    '  <h1>Lydvik Choir Festival: results</h1>',
    ...categories.filter((c) => c.ranked.length > 0).map(categoryTable),
    '  <h2>Prizes</h2>',
    `  <p>Grand Prix: ${escapeHtml(prizeText(grandPrix))}</p>`,
    `  <p>Audience prize: ${escapeHtml(prizeText(audiencePrize))}</p>`,
    '</body>',
    '</html>',
  ].join('\n')}\n`;
}
