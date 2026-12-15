# Slugs for the new blog URLs

Hi – we are moving the blog to new URLs and need a slug function. Please write `slugify(title)` in `work/slugify.js` (plain Node, no packages) and export it.

What it has to do:

1. The slug is all lowercase.
2. Every run of spaces or punctuation becomes a single hyphen, and the slug never starts or ends with a hyphen.
3. Polish letters become plain ASCII: ą→a, ć→c, ę→e, ł→l, ń→n, ó→o, ś→s, ź→z, ż→z (capitals too).
4. A slug is at most 60 characters long, and a cut slug does not end with a hyphen.
5. Add tests we can run with `node --test`.
6. Every one of the 2,318 article titles already in the CMS must get a unique slug, so each old link can be redirected to exactly one new one.

Thanks,
Ola
