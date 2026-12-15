# util.duration

`parse_duration(text)` turns a duration such as `45s`, `2m`, `1h30m` or `1h5m20s` into whole seconds. Units are `h`, `m` and `s`, each at most once, in that order. Anything else raises `ValueError`.

Run the tests with `python3 -m unittest`.
