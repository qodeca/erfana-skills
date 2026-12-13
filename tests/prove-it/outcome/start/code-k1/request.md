# From heat sheet to final result

Hi,

as you know the meet desk stops being useful the moment the first race starts. It reads entries and prints the heat sheet, and from then on Torunn and I work with paper, a calculator and a lot of coffee. At the Harbour Cup we had to correct the club points twice after the prize giving, and I do not want to stand there again. Please extend the desk so that it takes us from the results of the prelims to the final report.

The rules are in `docs/meet-rules.md`. The clubs agreed on that text, so please do not change it, and follow it for everything below. Where this letter and the rules touch the same thing they should say the same; if you think they do not, tell me.

**Results.** `results <meet> <csv>` reads a file from the timing system with the header `event,round,swimmer,result`. The round is `prelim`, `swimoff` or `final`, the result is a time or `DQ`, `DNS` or `DNF`. An event without finals is swum once, and the timing system calls that round `final`. The referee often corrects something later, so a new result for the same swimmer in the same event and round takes the place of the old one. Two results for the same swimmer, event and round inside one file are a mistake, though. If anything in the file is wrong, import nothing and tell me every bad line with its number, not only the first. Bad means: an event, round or result that does not exist, a swimmer who is not entered in the event, a prelim or swim-off for an event without finals, a final for somebody who was not drawn for it, or prelims and swim-offs of an event whose finals are already drawn.

**Finals.** `scratch <meet> <event> <swimmer>` takes a swimmer out of the finals, as long as they are not drawn. `finals <meet> <event>` draws the A final and, if there are more than eight swimmers, the B final. It should refuse while a swimmer who is entered in the event has no prelim result, when the finals are drawn already, and when a swim-off is needed. In that last case it names the swimmers who have to swim it. Once we have their `swimoff` results, the same command must go through.

After the draw the finals also go on the heat sheet: after the heats of their event, the B final before the A final because that is how we swim them, with the prelim times. Apart from that the heat sheet has to come out exactly as it does today, since the print shop reads it with a script.

**Report.** `report <meet>` prints the results of every event: place, name, club and time. Show only the round that decides, so for an event with finals just the finals. Swimmers without a place come after the others, by swimmer number, with a `-` for the place, and with `DQ`, `DNS` or `DNF`, or with their time and `EX` if they swam exhibition. If an event has nothing to show, write `no results yet`. Below that come the points of all clubs that have a swimmer at the meet, also those with 0, most points first and clubs with equal points by name. Always print one decimal.

**Records.** `records <meet> <records>` compares the meet with the records file of the federation and prints every record that was broken, with the new time, the swimmer, the club and the old record. The file maps the name of an event to `{ "time": "58.10", "name": "Ida Moe" }`. If an event is not in the file, its best time is the first record. Only the best time of the meet counts for an event. If two swimmers share it, list both, but do not list anybody twice. If there is nothing, say `no new records`. The file belongs to the federation: read it, never write it.

**Undo.** We are tired people typing in a noisy hall. `undo <meet>` goes back to how the meet was before the last command that changed it, whichever command that was. One step is enough, and a second `undo` in a row should say that there is nothing to undo. A command that was refused has changed nothing, so it does not count: I still want to get back to before the one that went through.

The usual things stay as they are: `meet.json` files from before this work must still load, fields that our website puts into them must survive, a refused command gives a reason on stderr and exit code 1, and no packages (Node 22). Please put the new commands in the README and write tests for the new parts. `npm test` should run them all.

Thank you!
Sindre
