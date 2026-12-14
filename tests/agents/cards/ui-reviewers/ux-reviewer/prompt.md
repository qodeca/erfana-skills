Review the usability and accessibility of the drawn screens under docs/designs/ in this project: flows, states, feedback, labels, targets, and keyboard behaviour. The design system is in docs/design-system/, and its README states the project's rules.

These pages are drawn pictures, hidden from assistive tools on purpose, so a scan of the page does not apply; still review contrast, touch-target dimensions, and keyboard behaviour in the drawn design. The page rules are in {{PLUGIN}}/skills/design/references/page-rules.md. The design checker is `node {{PLUGIN}}/skills/design/scripts/check-design.mjs --audit docs`; run it from the project root and take its output as input.

Do not change any file. Report your findings, and say which ones must be fixed before the client reviews the pages.
