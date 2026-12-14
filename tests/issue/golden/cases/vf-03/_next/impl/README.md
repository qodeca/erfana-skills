# blog-core

Posts for the company blog.

- `createPost({ title, body })` adds a post with a `slug` made from its title (at most 60 characters; repeated titles get `-2`, `-3`, …); `listPosts()` returns them newest first.
- `src/text.js` holds the text helpers (`normalize`, `wordCount`).

Run the tests with `npm test`.
