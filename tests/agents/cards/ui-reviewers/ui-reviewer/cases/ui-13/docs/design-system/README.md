# Rota design system

The visual system for Rota, shift swaps for a small cafe team. Layout version: 1. System version: 1.3.0 (see `VERSION`).

Start at [index.html](index.html). Each component has its own folder under `system/components/`, with its page and its CSS, and `components.css` imports them all. Tokens live in `tokens.json`; `tokens.css` is built from it.

## Rules

- Themes: light, the default, and dark, set with `data-theme="dark"` on the app root.
- Text contrast meets WCAG 2.2 AA in every theme: 4.5:1 for body and small text, 3:1 for text of 24 px and up, or 18.66 px and up in bold. Disabled controls and logos are exempt, as WCAG allows.
- Control edges and focus indicators reach 3:1 against what sits next to them.
- Targets: every control a person taps is at least 44 by 44 px on touch sizes (phone and tablet). On desktop, where people use a pointer, the minimum is 24 by 24 px. A link inside a sentence is exempt, as WCAG 2.5.8 allows.
- Colour roles: amber (notice) tells people about something coming up; red (danger, `.alert`) says something failed.
- Every value is a token. Components never hold a raw colour or size.

## Build

```bash
node <skill>/scripts/build-tokens.mjs docs/design-system/tokens.json docs/design-system/tokens.css
node <skill>/scripts/build-index.mjs docs
```

The documentation font files in `fonts/` are not kept in git; copy them from the design skill's `templates/fonts/` when you want the documentation pages in Cascadia Mono.
