# Review findings

Findings from the review of the last commit.

| id | severity | location | quote | problem | fix |
|---|---|---|---|---|---|
| F1 | high | tags.py:10 | `return (name or "").strip().title()` | `display_name(None)` raises `AttributeError: 'NoneType' object has no attribute 'strip'`, so a product without a name breaks the listing page. | Handle a missing name before calling `strip`. |
| F2 | high | tags.py:14 | `return "{:,}".format(n)` | The `,` format follows the server locale, so on servers started with `LANG=pl_PL.UTF-8` counts print as `1 234 567` or `1.234.567`, against the README. | Format the number by hand with a fixed separator. |
| F3 | high | tags.py:6 | `return tags.find(tag) > 0` | A tag at the start of the string is not found: `find` returns 0 for it, and `0 > 0` is false, so `has_tag("sale,new", "sale")` is `False` and the sale badge is missing on those products. | Use `tag in split_tags(tags)`. |
