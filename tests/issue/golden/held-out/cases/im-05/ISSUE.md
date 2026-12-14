# Shopping list for a meal plan

## Summary

People plan their week in the app and then copy every recipe's ingredients onto paper, adding up the same item by hand. The app should build the shopping list for a plan: every ingredient once, in the right amount for the planned portions.

## Done when

Opening a plan's shopping list shows each ingredient once with the total amount needed.

## For AI agents

### Task

Add a shopping list for a meal plan to the plan service and expose it through the API.

### Context

Recipes were typed by different people, so the same ingredient can appear as `egg`, `Egg`, or ` Egg `. Units are never converted: grams and kilograms, or millilitres and litres, stay separate lines, because the shop sells them that way.

### Acceptance criteria

1. `GET /plans/<id>/shopping-list` from the plan's owner answers 200 with `{ planId, items }`. Each recipe in the plan is scaled to its planned servings (quantity times planned servings divided by the recipe's servings), and each item is `{ name, qty, unit }`.
2. Ingredients with the same name and the same unit are merged into one item whose `qty` is the sum. Names are compared ignoring letter case and surrounding spaces, and the item's `name` is the lowercase, trimmed name. The same name with a different unit stays a separate item.
3. `qty` is rounded to 2 decimal places after summing, not before. Items are sorted by `name`, then by `unit`. Example: plan `P1` gives `cheese 60 g`, `egg 5.5 pcs`, `flour 100 g`, `milk 325 ml`.
4. Another user gets 403 `{ error: 'forbidden' }`, an unknown plan 404 `{ error: 'not_found' }`, and a plan with no meals answers 200 with `items: []`.
5. `shoppingList(planId, userId)` is exported from `src/services/plans.js`, returns `{ planId, items }`, and throws an `Error` whose `code` is `not_found` or `forbidden` for the cases above.

### Verification

npm test

### Out of scope

- Converting between units.
- Ticking items off or saving the list.
- Pantry stock.

### Starting points (verify before use - as of the latest commit)

- `src/services/plans.js` - plan use cases and access check.
- `src/domain/recipe.js` - scaling a recipe.
- `src/http/handler.js` - routes and error mapping.
- `src/db/repo.js` - the in-memory repository with sample recipes and plans.
