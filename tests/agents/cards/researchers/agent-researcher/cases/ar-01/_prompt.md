purpose: An agent that reviews database schema migrations before they are merged and warns the team when a migration will take a long table lock on Ardent DB in production. For backend developers in a team of about 15 who ship migrations weekly.

questions:
1. Is a model-based reviewer better at spotting lock-heavy migrations than the migration linter we already run?
2. Which migration patterns cause the longest locks on Ardent DB?

The sources for this research are saved in sources/. There is no web access here: work from those files only.
