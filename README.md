# gtfs-timetables-animated-compare

This web app lets you replay scheduled public transport and see how timetables changed over time. It uses archived GTFS timetables to show where buses and trams were scheduled to be. It does not show where vehicles actually went.

The first release uses one Leaflet map with OpenStreetMap tiles and two archived timetables. You can pick a service date and a line, play or pause the animation, jump to a time, change the speed, and switch between timetable versions without resetting the map or the clock.

Later releases can replay the whole network across days, weeks, or years and compare two timetables on maps placed side by side. Live tracking and journey planning are out of scope.

## Getting started

Requirements: Node.js 20.19+ or 22.12+, and npm.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`). The starter page displays the **Public Transport Timetable Player** title.

## Offline GTFS fixture import

Import the bundled fixture and print its stop times and shape points as JSON:

```sh
npm run import:gtfs
```

Pass a different local GTFS directory as the first argument when needed:

```sh
npm run import:gtfs -- ./path/to/feed
```

The importer requires `stop_times.txt` and `shapes.txt`, orders stop times by
trip and stop sequence, and orders shape points by shape and point sequence.

## Tests and production build

Run the test suite:

```sh
npm test
```

Create a production build in `dist/`:

```sh
npm run build
```
