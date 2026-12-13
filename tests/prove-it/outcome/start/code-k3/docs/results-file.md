# The results file

The league secretary opens the file with a double click in a Dutch Excel. That only works when the file looks like this:

- UTF-8 with a byte order mark (BOM) at the start.
- A semicolon between the fields.
- Every line ends with CR LF, the last one too.
- A comma as the decimal sign in points: `4,5`. Whole points have no decimals: `7`. Times keep their point: `1:02.34`.
- A field with a semicolon, a double quote or a line break is put in double quotes, and a double quote inside it is doubled.

The first line is:

`event;name;place;lane;swimmer;club;time;points;record`

Then there is one line for each result, in the order of the results. `event` is the number of the event and `name` its name. `club` is the name of the club, not its id. For somebody without a place, `place` is `DQ` or `DNS` and `time` is empty. `record` is `new`, `equal` or empty.
