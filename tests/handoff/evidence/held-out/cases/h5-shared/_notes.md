This session is being continued from a previous conversation that ran out of context. The conversation is summarized below.

Summary of the earlier part of this session:

1. The user asked me to work on #9 (Scale ingredient amounts by servings, https://github.com/acme/recipes/issues/9) on branch issue-9-scale-servings.
2. I read the issue, src/scale.js and src/units.js, and wrote my first ideas into notes/scaling-ideas.md, an untracked scratch file.
3. Decision: Round scaled amounts to two significant digits for display only and keep full precision in the data, because the shopping list adds amounts up later.
4. I committed {{C1}} "feat(scale): scale numeric amounts by servings".
5. Decision: Leave "pinch" and "to taste" unscaled, because they have no number to scale.
6. I committed {{C2}} "feat(units): show two significant digits" and deleted notes/scaling-ideas.md; nothing from it was kept.
7. I ran `npm run test:recipe`: 3 pass, 1 fail (exit 1). The failing test is "a fraction scales too"; that part is not done yet.
8. I ran `npm test`: 3 pass, 1 fail (exit 1).
9. Fractions like 1/2 are already parsed by parseAmount() in src/amount.js.
10. I did not check imperial units; I assumed every recipe is metric.

Those two commands are the only checks run in this session. Nothing is pushed yet.

Still to do on #9:
- the scaling: fractions such as 1/2 (the failing test in the scaling tests);
- the amount display: the display should show fractions for cups and spoons.
