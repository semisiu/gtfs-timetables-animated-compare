#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const defaultFeed = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../tests/fixtures/synthetic-feed",
);

function parseCsv(text, filename) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n") {
      row.push(field.replace(/\r$/, ""));
      if (row.some((value) => value !== "")) rows.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }
  if (quoted) throw new Error(`${filename}: unterminated quoted field`);
  if (field !== "" || row.length > 0) {
    row.push(field.replace(/\r$/, ""));
    if (row.some((value) => value !== "")) rows.push(row);
  }
  if (rows.length === 0) throw new Error(`${filename}: file is empty`);

  const headers = rows[0];
  return rows.slice(1).map((values, index) => {
    if (values.length !== headers.length) {
      throw new Error(`${filename}: row ${index + 2} has ${values.length} fields; expected ${headers.length}`);
    }
    return Object.fromEntries(headers.map((header, column) => [header, values[column]]));
  });
}

async function readTable(feedDir, filename, requiredHeaders, optional = false) {
  const filePath = path.join(feedDir, filename);
  let text;
  try {
    text = await readFile(filePath, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") {
      if (optional) return [];
      throw new Error(`Missing required GTFS file: ${filePath}`);
    }
    throw error;
  }

  const header = text.split(/\r?\n/, 1)[0].split(",");
  const missing = requiredHeaders.filter((name) => !header.includes(name));
  if (missing.length) {
    throw new Error(`${filename}: missing required column${missing.length > 1 ? "s" : ""}: ${missing.join(", ")}`);
  }
  return parseCsv(text, filename);
}

/** Return the service IDs active on a YYYYMMDD or YYYY-MM-DD service date. */
export function resolveActiveServiceIds(serviceDate, calendars = [], calendarDates = []) {
  const date = serviceDate.replaceAll("-", "");
  if (!/^\d{8}$/.test(date)) throw new Error(`Invalid service date: ${serviceDate}`);
  const year = Number(date.slice(0, 4));
  const month = Number(date.slice(4, 6));
  const day = Number(date.slice(6, 8));
  const parsedDate = new Date(Date.UTC(year, month - 1, day));
  if (parsedDate.getUTCFullYear() !== year || parsedDate.getUTCMonth() !== month - 1 || parsedDate.getUTCDate() !== day) {
    throw new Error(`Invalid service date: ${serviceDate}`);
  }

  const weekday = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"][parsedDate.getUTCDay()];
  const active = new Set(calendars.filter((calendar) =>
    calendar.start_date <= date && date <= calendar.end_date && calendar[weekday] === "1",
  ).map((calendar) => calendar.service_id));

  for (const exception of calendarDates) {
    if (exception.date !== date) continue;
    if (exception.exception_type === "1") active.add(exception.service_id);
    else if (exception.exception_type === "2") active.delete(exception.service_id);
  }
  return [...active].sort();
}

/** Match ordered stop rows to a shape, returning shape distance and point index. */
export function matchStopsToShape(stopRows, shapePoints) {
  if (!shapePoints.length) return [];
  const numeric = (value) => value !== undefined && value !== null && value !== "" && Number.isFinite(Number(value));
  const shapeDistances = shapePoints.map((point) => Number(point.shape_dist_traveled));
  const distancesValid = shapePoints.every((point) => numeric(point.shape_dist_traveled)) &&
    shapeDistances.every(Number.isFinite) &&
    shapeDistances.every((distance, index) => index === 0 || distance >= shapeDistances[index - 1]);
  const stopDistances = stopRows.map((stop) => Number(stop.shape_dist_traveled));
  const stopDistancesValid = stopRows.every((stop) => numeric(stop.shape_dist_traveled)) &&
    stopDistances.every((distance, index) => Number.isFinite(distance) &&
      distance >= shapeDistances[0] && distance <= shapeDistances.at(-1) &&
      (index === 0 || distance >= stopDistances[index - 1]));

  if (distancesValid && stopDistancesValid) {
    return stopRows.map((stop, index) => {
      let pointIndex = shapeDistances.findIndex((distance) => distance >= stopDistances[index]);
      if (pointIndex < 0) pointIndex = shapeDistances.length - 1;
      return { ...stop, matchedShapeDistance: stopDistances[index], matchedShapePointIndex: pointIndex };
    });
  }

  const matched = [];
  let firstSegment = 0;
  for (const stop of stopRows) {
    const lat = Number(stop.stop_lat);
    const lon = Number(stop.stop_lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      matched.push({ ...stop, matchedShapeDistance: null, matchedShapePointIndex: null });
      continue;
    }
    let bestIndex = firstSegment;
    let bestDistance = Infinity;
    for (let segment = firstSegment; segment < shapePoints.length; segment += 1) {
      const pointLat = Number(shapePoints[segment].shape_pt_lat);
      const pointLon = Number(shapePoints[segment].shape_pt_lon);
      const distance = (pointLat - lat) ** 2 + (pointLon - lon) ** 2;
      if (distance < bestDistance) {
        bestDistance = distance;
        bestIndex = segment;
      }
    }
    firstSegment = bestIndex;
    const rawDistance = shapePoints[bestIndex].shape_dist_traveled;
    const suppliedDistance = rawDistance !== undefined && rawDistance !== null && rawDistance !== ""
      ? Number(rawDistance)
      : Number.NaN;
    matched.push({
      ...stop,
      matchedShapeDistance: Number.isFinite(suppliedDistance) ? suppliedDistance : null,
      matchedShapePointIndex: bestIndex,
    });
  }
  return matched;
}

export async function importGtfs(feedDir) {
  const [stopTimes, shapePoints, trips, stops, calendars, calendarDates] = await Promise.all([
    readTable(feedDir, "stop_times.txt", ["stop_id", "stop_sequence"]),
    readTable(feedDir, "shapes.txt", ["shape_id", "shape_pt_sequence"]),
    readTable(feedDir, "trips.txt", ["trip_id", "shape_id"]),
    readTable(feedDir, "stops.txt", ["stop_id", "stop_lat", "stop_lon"]),
    readTable(feedDir, "calendar.txt", ["service_id", "start_date", "end_date"], true),
    readTable(feedDir, "calendar_dates.txt", ["service_id", "date", "exception_type"], true),
  ]);

  stopTimes.sort((a, b) =>
    (a.trip_id ?? "").localeCompare(b.trip_id ?? "") ||
    Number(a.stop_sequence) - Number(b.stop_sequence),
  );
  shapePoints.sort((a, b) =>
    a.shape_id.localeCompare(b.shape_id) ||
    Number(a.shape_pt_sequence) - Number(b.shape_pt_sequence),
  );

  const tripsById = new Map(trips.map((trip) => [trip.trip_id, trip]));
  const stopsById = new Map(stops.map((stop) => [stop.stop_id, stop]));
  const pointsByShapeId = new Map();
  for (const point of shapePoints) {
    const points = pointsByShapeId.get(point.shape_id) ?? [];
    points.push(point);
    pointsByShapeId.set(point.shape_id, points);
  }
  const stopRowsByTrip = new Map();
  for (const stopTime of stopTimes) {
    const rows = stopRowsByTrip.get(stopTime.trip_id) ?? [];
    const stop = stopsById.get(stopTime.stop_id);
    rows.push({
      ...stopTime,
      stop_name: stop?.stop_name,
      stop_lat: stop?.stop_lat,
      stop_lon: stop?.stop_lon,
    });
    stopRowsByTrip.set(stopTime.trip_id, rows);
  }
  const matchedStopTimes = [];
  for (const [tripId, rows] of stopRowsByTrip) {
    const shapeId = tripsById.get(tripId)?.shape_id;
    const points = pointsByShapeId.get(shapeId);
    if (!points?.length) matchedStopTimes.push(...rows);
    else matchedStopTimes.push(...matchStopsToShape(rows, points));
  }

  return { stopTimes: matchedStopTimes, shapePoints, trips, calendars, calendarDates };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const feedDir = path.resolve(process.argv[2] ?? defaultFeed);
  try {
    const imported = await importGtfs(feedDir);
    process.stdout.write(`${JSON.stringify(imported, null, 2)}\n`);
  } catch (error) {
    process.stderr.write(`GTFS import failed: ${error.message}\n`);
    process.exitCode = 1;
  }
}
