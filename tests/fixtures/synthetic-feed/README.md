# Synthetic GTFS fixture

This local, download-free fixture has one route (`C1`), two overlapping trips,
three stops, and a five-point curved shape. The first trip departs `stop-a` at
08:00, reaches `stop-b` at 08:05, waits there until 08:08, and ends at
`stop-c` at 08:13. The second trip departs at 08:02, reaches `stop-b` at 08:07,
waits there until 08:10, and ends at 08:15.

`expected-results.json` gives exact sample times and expected timeline states
and positions. The moving sample is halfway through the first scheduled leg,
at shape distance 1.0. The wait sample falls between the middle stop's arrival
and departure. Times are local to the feed's `Europe/Warsaw` timezone on the
weekday service date in the expected results.

These are source fixture files for tests; they do not imply an importer or
runtime feed-loading implementation.
