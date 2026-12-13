# Files of a race

All CSV files use semicolons, have a header line, and are read by column name. There are no quotes, so a field cannot contain a semicolon.

## race.json

| Field | Meaning |
|---|---|
| `name`, `year` | For the heading and the categories |
| `start` | Time of day of the gun |
| `course` | The points in the order in which they are passed. The first is the start, the last the finish |
| `course[].point` | Short name of the mat, as in `reads.csv`. A point that is passed twice is in the list twice |
| `course[].name` | Name for people |
| `course[].closes` | Closing time, time of day. Optional |
| `records` | Course records, `F` and `M` |

A race starts and ends on the same day.

## entries.csv

| Column | Meaning |
|---|---|
| `bib` | Number, unique |
| `name`, `club` | Text. The club can be empty |
| `sex` | `F` or `M` |
| `born` | Year |

## reads.csv

One line for each time a mat has read a chip. The order of the lines means nothing.

| Column | Meaning |
|---|---|
| `box` | Number of the timing box under the mat |
| `seq` | Running number of the read in this box. It begins at 1 again when the box has been without power, which happens when somebody changes the battery |
| `bib` | Number of the runner. Numbers without an entry are counted in the report and otherwise left alone |
| `point` | As in `race.json` |
| `time` | Time of day, with up to three decimals |

## decisions.csv

What the jury has decided. The file can be missing.

| Column | Meaning |
|---|---|
| `nr` | Number of the decision, unique |
| `bib` | The runner |
| `kind` | `penalty` or `credit` (value in whole seconds), `dsq` (no value), `category` (value is the age group the runner belongs to, for example `V40`, when the year on the entry form was wrong) |
| `value` | See `kind` |
| `reason` | Text for the report |
