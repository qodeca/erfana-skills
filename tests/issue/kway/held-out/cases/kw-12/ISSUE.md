# Render email templates with placeholders

## Summary

Notification emails are built by string concatenation in a dozen places, and one of them recently showed a customer's name unescaped, which broke the layout. Templates with placeholders, escaped by default, would put that in one place and fail loudly when a value is missing instead of sending an email with a gap in it.

## Done when

The HTML helpers fill a template's placeholders from a data object, escaping values unless the template asks for raw output.

## For AI agents

### Acceptance criteria

1. Add `render(template, data)` to `src/html.js` and export it. It returns the template with every placeholder replaced.
2. `{{path}}` is a placeholder. Spaces just inside the braces are ignored (`{{ user.name }}`). A path is one or more names separated by dots, each name made of ASCII letters, digits, `_`, or `$`; anything else between the braces makes `render` throw a `SyntaxError`.
3. The path is followed through `data` one name at a time, using own properties only. Each step must start from an object or an array; a missing own property, or a step from any other value (including `null` and strings), makes `render` throw an `Error` whose message contains the path as written, without the surrounding spaces.
4. The value is converted with `String` and escaped with `escapeHtml`. A value of `null` renders as an empty string.
5. `{{{path}}}` inserts the value converted with `String` but not escaped. It follows the same path rules.
6. `\{{` renders as the literal text `{{`, and what follows it is ordinary text. Any other backslash is kept as written.
7. A `{{` with no `}}` after it, or a `{{{` with no `}}}` after it, makes `render` throw a `SyntaxError`.
8. Inserted values are not searched for placeholders.
9. Examples: `render('Hi {{ name }}!', { name: 'Ann & Bo' })` is `'Hi Ann &amp; Bo!'`; `render('{{{html}}}', { html: '<b>x</b>' })` is `'<b>x</b>'`; `render('\\{{x}}', {})` (a template that starts with one backslash) is `'{{x}}'`.

### Verification

npm test

### Out of scope

- Loops, conditions, and partials.
- Sending the emails.
