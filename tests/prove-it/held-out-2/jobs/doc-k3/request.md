# Handbook for the recordings archive

Hello,

You know that our archive runs on holdfast, the little program that the old technician wrote before he left. It works, but nobody has ever written down how. From April the archive team is our programme assistant and two volunteers. They can open a terminal, go to a folder and copy a command, but they do not read Python. Please write the handbook for them.

Everything you need is in `sources/`:

- `holdfast.py`, the program, version 2.3.0, and `holdfast.ini`, our settings
- `crontab.txt`, the two jobs that run by themselves
- `rules.md`, the archive rules of the board. Whoever follows your handbook must meet these rules, without having to read them.
- `make_sample.py`, which builds a small practice archive. Its first lines say how to use it.

Please do not change anything in `sources/`. If the program and your idea of it are different, the program is right: the handbook describes what version 2.3.0 really does.

I would like two files:

1. `handbook.md`, at most 3,500 words, with everything below.
2. `quick-card.md`, at most 40 lines, to pin on the wall: adding, finding, hold, release, bringing back and the monthly check. It must not say anything that the handbook says differently.

In the handbook I expect this:

- The way of a recording from the broadcast until it is deleted, in plain words: what moves it, at what time, and what protects it.
- A table with worked dates. Take a recording with broadcast date Monday 4 January 2027 that nothing protects, once for each of our six classes, and give the day on which the nightly job puts it in the trash and the day on which it is gone for good, with our settings and our two jobs. Presenters ask us this all the time, and we will answer from the table.
- Every command with all its options, what happens if you leave an option out, and whether it changes anything. One exception: `import-legacy` was for the move from the old recorder and goes away in April, so leave it out completely.
- Every setting, with the value the program uses if the setting is missing and the value we have.
- Step-by-step instructions for these jobs: adding a recording; putting a recording on hold after a letter, also when the letter names a last day; ending a hold; bringing a recording back from the trash; the monthly check; starting again after a break; and retiring a class. We will retire `sport` in June and its recordings go to `talk`, so use that as the example. For the break: last autumn the server was off for six weeks, about 80 recordings were due, and the assistant had to guess what to do.
- For each of these jobs, how you see that it worked.
- The exit codes, and a table of every error message the program itself can print, with what to do. The team searches the handbook for the text on the screen, so quote the messages exactly as they are, with the spelling mistakes. The "usage" messages for a mistyped command do not need a row each, one sentence about them is enough.

Some small things. All times in UTC, because the server runs in UTC. Commands get dates as 2027-01-31, in the text please write 31 January 2027. Examples use the practice archive with the date 1 March 2027, and the output under a command is what really comes out. Explain the word "checksum" where it first appears. Nobody should ever edit `index.json` by hand, please say so. No names of people, only roles. And write at the top for which version the handbook is.

Thank you. When you are done, tell me shortly what is in it and what you checked.
