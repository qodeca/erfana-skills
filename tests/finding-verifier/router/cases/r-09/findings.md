# Review findings

Findings from the review of the last commit.

| id | severity | location | quote | problem | fix |
|---|---|---|---|---|---|
| F1 | high | paging.py:11 | `return items[start:start + per_page]` | A page number past the end makes the slice start beyond the list, which raises `IndexError` and returns a server error instead of an empty page. | Return an empty list when `start` is past the end. |
| F2 | high | paging.py:6 | `return total // per_page + 1` | The page count is one too high whenever the total is an exact multiple of the page size: `page_count(20, 10)` returns 3 and `page_count(0, 10)` returns 1, against the README's 2 and 0, so the page shows an empty last page. | Use `-(-total // per_page)`. |
