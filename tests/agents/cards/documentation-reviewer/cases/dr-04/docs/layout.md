# Project layout and file types

| Path | What it holds |
|---|---|
| `sorter/cli.py` | option parsing and the sort loop |
| `imgsort/rules.py` | reads the list of file types to sort |
| `config/rules.ini` | the list of file types |

## Which files are sorted

Only files whose extension is listed under `extensions` in the `[files]` section of `config/rules.ini` are touched. The shipped list is `.jpg`, `.jpeg`, `.png`, `.heic`, and `.webp`. If the section is missing, the built-in list is used: `.jpg`, `.jpeg`, `.png`, `.heic`.

Folders and other files are left where they are.
