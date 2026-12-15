# Safe template rendering

`render` in `src/render.js` replaces `{{name}}` with plain string replacement: no
nested values, and customer-supplied text is inserted into HTML unescaped.
Rewrite `render(template, data)`:

- `{{ path }}` - spaces inside the braces are optional. `path` is a dotted path into
  `data` (`order.customer.name`). The value is converted with `String` and
  HTML-escaped: `&` `<` `>` `"` `'` become `&amp;` `&lt;` `&gt;` `&quot;` `&#39;`.
- `{{{ path }}}` - the same, without escaping.
- A missing value, `null` or `undefined` renders as an empty string. `0` and `false`
  render as `0` and `false`.
- `{{! any text }}` is a comment and renders as nothing.
- An opening `{{` with no closing `}}` throws `SyntaxError('Unclosed tag')`.
- Everything else is copied unchanged.
