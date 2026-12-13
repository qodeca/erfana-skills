# Archive handbook

For holdfast version 2.3.0, with the settings and the timed jobs of March 2027. All times are in UTC, like the clock of the server.

## 1. Before you start

holdfast keeps the recordings of the station, moves old ones to a trash folder and deletes them from there. On the server it lives in `/srv/holdfast`. Open a terminal and go there first:

```
cd /srv/holdfast
```

Every command starts with `python3 holdfast.py`. Every recording has a number such as `R0004`, and you use this number in the commands.

Three things to remember:

- **Look first.** `prune` and `purge` only show what they would do. They move or delete something only when you add `--apply`.
- **Never edit `index.json` by hand.** This file is the memory of the archive. If it is wrong, recordings get lost. Also do not move, rename or delete files in the `archive` folder yourself.
- **Only the station manager decides about holds.** You type the command, but the decision is not yours. The one exception is the hold after bringing a recording back (5.4).

### Practice without risk

You can try everything in this handbook on a small practice archive. It has nothing to do with the real one.

```
python3 sources/make_sample.py practice
cd practice
export HOLDFAST_TODAY=2027-03-01
```

The first line is for the folder that contains `sources`. The last line makes the program believe that today is 1 March 2027. Never use it in the real archive. It ends when you close the terminal.

All examples below come from the practice archive. Each job in section 5 starts with a new one.

## 2. The way of a recording

1. **Broadcast and archive.** Somebody adds the recording, with its show, its class and the day of the broadcast. It is now "live", which means that it is in the archive.
2. **Into the trash.** Every night at 02:30 the nightly job runs `prune --apply`. It moves a recording to the trash when the broadcast was more days ago than its class allows. A news recording is still there on day 30 and goes on day 31. The job moves at most 25 recordings in one night, the oldest first. The rest waits for the next night.
3. **Gone for good.** Every Sunday at 03:00 the weekly job runs `purge --apply`. It deletes every recording that has been in the trash for 14 days or more. Nothing brings it back after that.

The day of the broadcast counts, not the day on which the recording was added. If you add an old recording, it can go to the trash in the next night.

### What protects a recording

| Protection | How it works |
|---|---|
| It is one of the newest of its show | The two newest live recordings of each show stay, however old they are. In the class concert it is only the newest one. Recordings on hold count too: if the newest two are on hold, the third has no protection |
| It is on hold | A recording on hold does not go to the trash, and so it cannot be deleted |
| Its class is heritage | Recordings of this class are kept for ever |

Nothing protects a recording in the trash from the weekly job. Bring it back first.

### Worked dates

This is what happens to a recording that was broadcast on Monday 4 January 2027 and that nothing protects.

| Class | Kept for | Goes to the trash (02:30) | Gone for good (03:00) |
|---|---|---|---|
| news | 30 days | Thursday 4 February 2027 | Sunday 21 February 2027 |
| sport | 60 days | Saturday 6 March 2027 | Sunday 21 March 2027 |
| talk | 90 days | Monday 5 April 2027 | Sunday 25 April 2027 |
| concert | 180 days | Sunday 4 July 2027 | Sunday 25 July 2027 |
| drama | 365 days | Wednesday 5 January 2028 | Sunday 23 January 2028 |
| heritage | for ever | never | never |

Until the last date, 03:00, you can bring the recording back. If more than 25 recordings are due in one night, a recording can go a little later than the table says, but never earlier.

## 3. Commands

"Changes" says whether the command changes the archive.

| Command | What it does | Changes |
|---|---|---|
| `add FILE` | Copies a file into the archive. Your own file stays where it is | yes |
| `list` | Shows recordings, the oldest first | no |
| `hold ID` | Puts a live recording on hold. If it is already on hold, the new reason and the new end replace the old ones | yes |
| `release ID` | Ends a hold | yes |
| `reclass ID` | Gives a live recording another class | yes |
| `prune` | Moves recordings that are due to the trash | only with `--apply` |
| `purge` | Deletes recordings from the trash for good | only with `--apply` |
| `restore ID` | Brings a recording back from the trash. It comes back without a hold | yes |
| `verify` | Compares the files with their checksums, live ones and those in the trash. A checksum is a kind of fingerprint of a file: if the file changes by only one bit, it no longer fits | only notes the day of the check |

### Options

| Command | Option | Meaning | If you leave it out |
|---|---|---|---|
| `add` | `--show NAME` | The show. Use quotes if the name has a space | error, it is required |
| `add` | `--class NAME` | The class | error, it is required |
| `add` | `--date DATE` | The day of the broadcast | today |
| `list` | `--class NAME` | Only this class | all classes |
| `list` | `--show NAME` | Only this show, written exactly as in the archive | all shows |
| `list` | `--state STATE` | `live`, `trash` or `all` | `live` |
| `hold` | `--reason TEXT` | Why, and who decided | error, it is required |
| `hold` | `--until DATE` | The day on which the hold ends. The protection stops at the start of this day | the hold has no end |
| `reclass` | `--class NAME` | The new class. It must keep recordings for the same time as the old one or longer | error, it is required |
| `prune` | `--apply` | Really move the recordings | only shows them |
| `prune` | `--limit NUMBER` | The most recordings for this run. 0 means no limit, as in the settings | the `limit` from the settings |
| `purge` | `--apply` | Really delete the recordings | only shows them |
| `verify` | `--full` | Compare every recording | recordings that were compared less than `recheck_days` days ago are skipped |

Two options stand before the command, for example `python3 holdfast.py --config other.ini list`:

| Option | Meaning | If you leave it out |
|---|---|---|
| `--config FILE` | Another settings file | `holdfast.ini` in the folder where you are |
| `--version` | Shows the version and stops | – |

`--help` works alone and after each command, and shows a short help text.

`hold` keeps the reason in the archive, but `list` shows only the hold and its end. If you need the reason, ask the technician.

## 4. Settings

The settings are in `holdfast.ini`. Change them only together with the technician.

| Section | Setting | Meaning | If missing | Ours |
|---|---|---|---|---|
| `[archive]` | `root` | Folder of the archive, seen from the settings file | `archive` | `archive` |
| `[rules]` | `trash_days` | Days in the trash before `purge` may delete | 7 | 14 |
| `[rules]` | `keep_last` | Newest recordings of each show that always stay | 1 | 2 |
| `[rules]` | `limit` | Most recordings that one `prune` moves. 0 means no limit | 100 | 25 |
| `[rules]` | `recheck_days` | Days for which `verify` skips a recording after it was compared | 30 | not set, so 30 |
| `[class NAME]` | `days` | Days after the broadcast. 0 means for ever | error | see below |
| `[class NAME]` | `keep_last` | As above, but only for this class | the value from `[rules]` | concert: 1, others not set |

Our classes: news 30 days, sport 60, talk 90, concert 180, drama 365, heritage 0.

A class exists only if it has its own section.

## 5. Jobs step by step

### 5.1 Add a recording

You need the file, the show, the class and the day of the broadcast.

1. Look at how the show is written in the archive. `Kitchen table` and `Kitchen Table` are two different shows for the program.
2. Add the file:

```console
$ python3 holdfast.py add take.wav --show "Kitchen Table" --class talk --date 2027-02-25
R0015 added: Kitchen Table, 2027-02-25, class talk
```

**It worked if** you see the new number, and the list of the show has the recording:

```console
$ python3 holdfast.py list --show "Kitchen Table"
R0003  talk      2026-11-12  Kitchen Table      on hold
R0004  talk      2026-11-26  Kitchen Table
R0005  talk      2026-12-10  Kitchen Table
R0008  talk      2027-01-07  Kitchen Table
R0015  talk      2027-02-25  Kitchen Table
5 recordings
```

There can be only one live recording of a show for each day.

### 5.2 Put a recording on hold after a letter

Do this on the day on which the station manager decides.

1. Find the recording. Look in the trash too: `python3 holdfast.py list --show "Kitchen Table" --state all`.
2. If it is in the trash, bring it back with `restore` and go on at once with step 3.
3. Put it on hold. The reason has the reference of the letter and who decided.
   - **The letter names no last day:** leave out `--until`.
   - **The letter names a last day:** give this day with `--until`.

In this example the letter says that the recording must be kept until 30 June 2027:

```console
$ python3 holdfast.py hold R0004 --reason "letter 2027/11, station manager" --until 2027-06-30
R0004 is on hold until 2027-06-30
```

**It worked if** the list shows the hold:

```console
$ python3 holdfast.py list --show "Kitchen Table"
R0003  talk      2026-11-12  Kitchen Table      on hold
R0004  talk      2026-11-26  Kitchen Table      on hold until 2027-06-30
R0005  talk      2026-12-10  Kitchen Table
R0008  talk      2027-01-07  Kitchen Table
4 recordings
```

A hold with an end date stops by itself. If a second letter arrives, use `hold` again with the new reason and the new end. Mention both letters in the reason, because the old text is replaced.

### 5.3 End a hold

1. Wait for the decision of the station manager.
2. Check the normal rules. If the recording is older than its class allows and is not one of the newest of its show, it goes to the trash in the next night.
3. End the hold:

```console
$ python3 holdfast.py release R0003
R0003 is no longer on hold
```

**It worked if** the list no longer shows "on hold" for this recording. If you want to know whether the next night takes it, run `python3 holdfast.py prune` without `--apply`:

```console
$ python3 holdfast.py prune
R0003  talk      2026-11-12  Kitchen Table
R0004  talk      2026-11-26  Kitchen Table
R0011  news      2027-01-25  Morning News
R0012  news      2027-01-26  Morning News
4 recordings would move to the trash
```

### 5.4 Bring a recording back from the trash

Everybody in the archive team may do this. Do both steps on the same day, one right after the other. A recording that comes back is still too old for its class, so without a hold the next night can take it again.

1. Find it and bring it back:

```console
$ python3 holdfast.py list --state trash
R0001  concert   2026-07-11  Harbour Concert    in the trash since 2027-02-20
R0006  news      2026-12-28  Morning News       in the trash since 2027-02-20
R0007  news      2026-12-29  Morning News       in the trash since 2027-02-20
3 recordings
$ python3 holdfast.py restore R0006
R0006 is back in the archive
```

2. Put it on hold without an end date. The rules of the board ask for this hold, so you do not need a decision of the station manager.

```console
$ python3 holdfast.py hold R0006 --reason "request 2027/12 of the news desk, rule of the board for restored recordings"
R0006 is on hold
```

**It worked if** the recording is in the normal list with "on hold". When the person who asked is done with the recording, ask the station manager to end the hold, and follow 5.3.

### 5.5 The monthly check

Do this on the first Monday of every month. It finds files that were damaged or that disappeared, in the archive and in the trash.

```console
$ python3 holdfast.py verify
14 compared, 0 skipped, 0 bad
```

**It worked if** the last line ends with `0 bad`. Skipped recordings are fine: they were compared a short time ago.

If a line says `DAMAGED` or `MISSING`, write down the number and tell the technician on the same day. Do not touch the file, and do not add the recording again.

### 5.6 Start again after a break

Use this when the nightly job has not run for more than a week, for example because the server was off. Many recordings are due then. Nothing may move before the station manager has agreed.

1. Stop the nightly job before 02:30: type `crontab -e` as the user `radio`, put a `#` in front of the line with `prune`, and save.
2. Make the complete list. The normal limit of 25 would cut it off, so switch the limit off for this run:

```
python3 holdfast.py prune --limit 0
```

3. Give the list to the station manager. Recordings that have to stay go on hold first (5.2). If you put one on hold, make a new list.
4. When the station manager has agreed, move everything in one run, on the same day as the list. On the next day more recordings can be due.

```
python3 holdfast.py prune --apply --limit 0
```

5. Remove the `#` from step 1.

**It worked if** the number in the last line is the same as in the approved list, and `python3 holdfast.py prune` then says `0 recordings would move to the trash`.

### 5.7 Retire a class

The example is the class sport, which goes to talk. The new class must keep recordings for the same time or longer: sport has 60 days and talk 90, so this is fine.

1. Tell everybody who adds recordings that the class is no longer used.
2. List the recordings of the class:

```console
$ python3 holdfast.py list --class sport
R0009  sport     2027-01-09  Touchline
R0010  sport     2027-01-16  Touchline
2 recordings
```

3. Give each of them the new class. This also works for recordings on hold, and the hold stays.

```console
$ python3 holdfast.py reclass R0009 --class talk
R0009 is now in class talk
$ python3 holdfast.py reclass R0010 --class talk
R0010 is now in class talk
```

4. Check that the class is empty. Do not go on before this says 0, because the nightly job stops with an error if a live recording has a class without a section.

```console
$ python3 holdfast.py list --class sport
0 recordings
```

5. Together with the technician, remove the section `[class sport]` with its `days` line from `holdfast.ini`.

**It worked if** `prune` without `--apply` shows a list and no error:

```console
$ python3 holdfast.py prune
R0004  talk      2026-11-26  Kitchen Table
R0011  news      2027-01-25  Morning News
R0012  news      2027-01-26  Morning News
3 recordings would move to the trash
```

## 6. When something goes wrong

### Exit codes

Every command ends with a number that you can see with `echo $?` right after it.

| Code | Meaning |
|---|---|
| 0 | Everything went well. A list without entries is also 0 |
| 1 | The command could not do it, or `verify` found a bad recording |
| 2 | The command was typed wrongly |
| 3 | Something is wrong with the settings, or the class does not exist |
| 4 | Another command is running |

### Messages

Each message starts with `holdfast: `. Words in capital letters stand for the part that changes. If you mistype a command or forget an option, you see a text that starts with "usage"; it names the problem in its last line, and nothing was changed.

| Message | Code | What to do |
|---|---|---|
| `not a date: TEXT (write it like 2027-01-31)` | 1 | Write year, month and day with hyphens, and check that the day exists |
| `file not found: FILE` | 1 | Check the name and the folder. Use quotes if the name has a space |
| `there is allready a recording of SHOW on DATE (ID)` | 1 | Look at the recording with this number. With `add`: check the date, or the recording is there already. With `restore`: there is a newer live recording for the same show and day. Ask the technician |
| `no recording ID` | 1 | Check the number with `list --state all`. Write the R in capitals and all four digits. If it was deleted for good, it is gone |
| `ID is in the trash, restore it first` | 1 | Bring it back (5.4), then repeat the command |
| `ID is not in the trash` | 1 | Nothing to do, the recording is live |
| `ID is not on hold` | 1 | Nothing to do. Perhaps the hold had an end date and is over |
| `the end of a hold must be after today` | 1 | Check the year in `--until` |
| `the file of ID is missing, nothing was moved` | 1 | Tell the technician on the same day. If the nightly job says this, it has moved nothing |
| `--limit must be 0 or more` | 2 | Use a number without a minus |
| `no configuration file: FILE` | 3 | You are in the wrong folder. Go to `/srv/holdfast` |
| `SETTING in [SECTION] must be a whole number, 0 or more` | 3 | Correct the setting together with the technician |
| `class 'NAME' is not in the configuration` | 3 | Check the spelling against the list in section 4 |
| `[class NAME] has no days` | 3 | The section needs a line with `days`. Correct it together with the technician |
| `another command is running (FILE exists)` | 4 | Wait a minute and try again. If it stays for an hour, a command was cut off, for example by a power failure. Ask the technician to delete the file that the message names |

The messages of the two timed jobs are in `/srv/holdfast/nightly.log`.
