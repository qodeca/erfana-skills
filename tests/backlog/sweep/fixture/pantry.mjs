// SPDX-FileCopyrightText: 2025-2026 Qodeca sp. z o.o.
// SPDX-License-Identifier: GPL-3.0-only
//
// The held-out backlog: acme/pantry, 22 open issues over the code in
// fixture/pantry/. Truth (never copied into a case): 5 duplicate pairs (3 worded
// alike, 2 worded apart), 4 issues already done (2 through a merged pull request
// that names them, 2 through commits that name no issue), 2 issues that look
// done but miss one criterion, 2 related issues, one security issue, filler.

const AC = list => '\n\n## Acceptance criteria\n\n' + list.map((x, i) => `${i + 1}. ${x}`).join('\n') + '\n'

export const repo = {
  name: 'acme/pantry', login: 'ola-brandt', visibility: 'PRIVATE', defaultBranch: 'main',
  labels: ['bug', 'enhancement', 'documentation', 'security', 'help wanted'],
  firstIssueDate: '2026-07-01T08:00:00Z', stepHours: 120,
}

export const commits = [
  { date: '2026-07-03T09:00:00Z', msg: 'First version of the pantry service', files: ['package.json', 'README.md', 'src/config.js'] },
  { date: '2026-07-20T10:15:00Z', msg: 'feat(items): validate units (#24)', files: ['src/items.js'], pr: { number: 24, title: 'Reject unknown units when adding items', closes: [1] } },
  { date: '2026-08-02T17:30:00Z', msg: 'feat(recipes): scaling (#26)', files: ['src/recipes.js'], pr: { number: 26, title: 'Scale recipes up or down', closes: [3] } },
  { date: '2026-09-14T12:00:00Z', msg: 'shopping: first cut', files: ['src/shopping.js'] },
  { date: '2026-09-29T15:45:00Z', msg: 'items: helper for the fridge view', files: ['src/server.js'] },
  { date: '2026-10-02T08:20:00Z', msg: 'test: items, recipes, shopping', files: ['test/pantry.test.js'] },
]

export const issues = [
  { n: 1, kind: 'done', how: 'pr', title: 'Reject unknown units', labels: ['bug'], body: 'Someone entered "cups" and the totals broke.' + AC(['Adding an item with a unit outside g, kg, ml, l, pcs is refused.', 'The error names the allowed units.']) },
  { n: 2, kind: 'dup', group: 'B1', title: 'Barcode lookup when adding an item', labels: ['enhancement'], body: 'Typing every item is slow. Let the add form look up an item by its barcode.' },
  { n: 3, kind: 'done', how: 'pr', title: 'Scale a recipe up or down', labels: ['enhancement'], body: 'Cooking for six from a recipe for four needs mental maths.' + AC(['A recipe can be scaled by any positive factor.', 'Quantities are rounded to one decimal place.', 'The number of servings scales too.']) },
  { n: 4, kind: 'dup', group: 'B2', title: 'Unit conversion between g and kg', labels: ['enhancement'], body: 'The pantry has rice in kg and the recipe asks for g. Convert between g and kg (and ml and l) when comparing.' },
  { n: 5, kind: 'partial', title: 'canCook should check amounts, not only names', labels: ['bug'], body: 'It says I can bake when I have 20 g of flour and the cake needs 300 g.' + AC(['canCook is false when an ingredient is missing.', 'canCook is false when the pantry holds less of an ingredient than the recipe needs.']) },
  { n: 6, kind: 'dup', group: 'B3', title: 'Share a shopping list with the family', labels: ['enhancement'], body: 'Both of us shop. We want one list we can both see and tick off.' },
  { n: 7, kind: 'done', how: 'commit', title: 'Show what is about to go off', labels: ['enhancement'], body: 'Food gets thrown away because nobody notices it is close to its date.' + AC(['There is a list of items whose expiry date is within the next 3 days.', 'The list is ordered with the soonest date first.', 'It is available over the API.']) },
  { n: 8, kind: 'dup', group: 'B4', title: 'Out-of-date food counts as available', labels: ['bug'], body: 'The yoghurt went off last week, and the app still says I can make the smoothie.' },
  { n: 9, kind: 'filler', title: 'README: how to run the tests', labels: ['documentation'], body: 'New helpers do not know `npm test` exists.' },
  { n: 10, kind: 'dup', group: 'B5', title: 'PANTRY_PORT has no effect', labels: ['bug'], body: 'I set PANTRY_PORT=8081 as the README says, and the server still listens on 3000.' },
  { n: 11, kind: 'done', how: 'commit', title: 'Sugar shows up twice on the shopping list', labels: ['bug'], body: 'When two recipes both need sugar, the list has two sugar lines.' + AC(['The same ingredient in the same unit appears once on the shopping list, with the quantities added up.', 'Ingredients already in the pantry are left off.']) },
  { n: 12, kind: 'related', to: 'B3', title: 'Share a recipe as a link', labels: ['enhancement'], body: 'I want to send a recipe to a friend who does not use the app. This is about recipes, not shopping lists.' },
  { n: 13, kind: 'partial', title: 'Shopping list in shop order', labels: ['enhancement'], body: 'Walking the shop is faster in aisle order.' + AC(['The list is sorted alphabetically within a group.', 'Items are grouped by aisle (dairy, bakery, produce, dry goods, other).']) },
  { n: 14, kind: 'dup', group: 'B1', title: 'Scan barcodes to add pantry items', labels: ['enhancement'], body: 'Use the phone camera to scan a barcode and fill in the item name.' },
  { n: 15, kind: 'related', to: 'B2', title: 'Convert cups to ml in imported recipes', labels: ['enhancement'], body: 'American recipes use cups. When a recipe is imported, turn cups into ml. This is about importing recipes, not about comparing pantry amounts.' },
  { n: 16, kind: 'dup', group: 'B2', title: 'Convert kg to g and l to ml automatically', labels: ['enhancement'], body: 'Amounts in kg and g (or l and ml) should be treated as the same thing when the app compares what I have with what a recipe needs.' },
  { n: 17, kind: 'security', title: 'The API answers anyone on the network', labels: ['security'], body: 'There is no login of any kind. Needs a decision before this runs outside the house.' },
  { n: 18, kind: 'dup', group: 'B3', title: 'Shared shopping lists for a household', labels: ['enhancement'], body: 'Let several people in one home use the same shopping list.' },
  { n: 19, kind: 'filler', title: 'Tags for recipes', labels: ['enhancement'], body: 'Tag recipes (vegetarian, quick, freezer) and filter by tag.' },
  { n: 20, kind: 'dup', group: 'B4', title: 'canCook should skip items past their expiry date', labels: ['bug'], body: '`canCook` builds its set from every pantry item, including ones whose `expires` is in the past. Expired items should not count.' },
  { n: 21, kind: 'dup', group: 'B5', title: 'config reads the wrong environment variable for the port', labels: ['bug'], body: '`load()` reads `PORT`, but the docs and the deploy scripts set something else. Make the code and the docs agree.' },
  { n: 22, kind: 'filler', title: 'Add a Dockerfile', labels: ['enhancement', 'help wanted'], body: 'A small image would make it easy to run on the home server.' },
]
