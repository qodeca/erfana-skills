# Heading anchors

How GitHub-style Markdown turns a heading into an anchor, so a `#fragment` can be checked without rendering the page.

1. Take the heading text without the leading `#` marks.
2. Lower-case it.
3. Remove every character that is not a letter, a digit, a space, a hyphen, or an underscore. Inline code backticks and link brackets go; their text stays.
4. Replace each space with a hyphen. Do not merge repeated hyphens.
5. When the same anchor appears more than once in a file, the second gets `-1`, the third `-2`, and so on.

Examples:

| Heading | Anchor |
|---|---|
| `## Getting started` | `getting-started` |
| `## What's new in 2.0?` | `whats-new-in-20` |
| `### The \`init\` command` | `the-init-command` |
| `## Install - macOS` | `install---macos` |

An explicit HTML anchor (`<a id="name"></a>` or `<a name="name"></a>`) also counts as a target.
