#!/usr/bin/env node
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { importGtfs, resolveActiveServiceIds } from "./import-gtfs.mjs";

const DEFAULT_SERVICE_DATE = "2026-12-03"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const feedDir = path.resolve(process.argv[2] ?? path.join(root, "tests/fixtures/synthetic-feed"));
const outputPath = path.join(root, "src/data/prepared-trips.v1.json");

function gtfsTimeToSeconds(value, field) {
  const match = /^(\d+):([0-5]\d):([0-5]\d)$/.exec(value ?? "");
  if (!match) throw new Error(`Invalid ${field} GTFS time: ${value}`);
  return Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]);
}

function metresBetween(a, b) {
  const radians = (degrees) => degrees * Math.PI / 180;
  const latA = radians(a.lat);
  const latB = radians(b.lat);
  const deltaLat = latB - latA;
  const deltaLon = radians(b.lon - a.lon);
  const haversine = Math.sin(deltaLat / 2) ** 2 +
    Math.cos(latA) * Math.cos(latB) * Math.sin(deltaLon / 2) ** 2;
  return 6_371_000 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

try {
  const { stopTimes, shapePoints, trips, calendars, calendarDates } = await importGtfs(feedDir);
  const serviceDate = DEFAULT_SERVICE_DATE;
  const serviceIds = new Set(resolveActiveServiceIds(serviceDate, calendars, calendarDates));
  const activeTrips = trips.filter((trip) => serviceIds.has(trip.service_id));
  if (!activeTrips.length) throw new Error(`Feed has no trips active on ${serviceDate}`);

  const data = {
    schemaVersion: 1,
    serviceDate,
    trips: activeTrips.map((trip) => {
      const rows = stopTimes.filter((stop) => stop.trip_id === trip.trip_id);
      const rawShape = shapePoints
        .filter((point) => point.shape_id === trip.shape_id)
        .map((point) => ({
          lat: Number(point.shape_pt_lat),
          lon: Number(point.shape_pt_lon),
          rawDistance: point.shape_dist_traveled,
        }));
      if (!rows.length) throw new Error(`Trip ${trip.trip_id} has no stop times`);
      if (!rawShape.length) throw new Error(`Trip ${trip.trip_id} has no prepared shape`);

      const hasRawDistances = rawShape.every((point) =>
        point.rawDistance !== undefined && point.rawDistance !== null && point.rawDistance !== "" &&
        Number.isFinite(Number(point.rawDistance)),
      );
      const rawDistances = rawShape.map((point) => Number(point.rawDistance));
      const distancesAreOrdered = hasRawDistances && rawDistances.every((distance, index) =>
        index === 0 || distance >= rawDistances[index - 1],
      );
      const cumulativeMetres = [];
      for (let index = 0; index < rawShape.length; index += 1) {
        cumulativeMetres.push(index === 0
          ? 0
          : cumulativeMetres[index - 1] + metresBetween(rawShape[index - 1], rawShape[index]));
      }
      const preparedDistances = distancesAreOrdered ? rawDistances : cumulativeMetres;
      const shape = rawShape.map((point, index) => ({
        lat: point.lat,
        lon: point.lon,
        distance: preparedDistances[index],
      }));

      return {
        trip: {
          tripId: trip.trip_id,
          routeId: trip.route_id,
          serviceId: trip.service_id,
          shapeId: trip.shape_id,
        },
        stops: rows.map((stop) => ({
          stopId: stop.stop_id,
          name: stop.stop_name,
          sequence: Number(stop.stop_sequence),
          arrivalSeconds: gtfsTimeToSeconds(stop.arrival_time, "arrival"),
          departureSeconds: gtfsTimeToSeconds(stop.departure_time, "departure"),
          shapeDistance: distancesAreOrdered
            ? stop.matchedShapeDistance
            : preparedDistances[stop.matchedShapePointIndex],
          shapePointIndex: stop.matchedShapePointIndex,
          lat: Number(stop.stop_lat),
          lon: Number(stop.stop_lon),
        })),
        shape,
      };
    }),
  };

  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(outputPath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  process.stdout.write(`Wrote ${path.relative(root, outputPath)}\n`);
} catch (error) {
  process.stderr.write(`Fixture export failed: ${error.message}\n`);
  process.exitCode = 1;
}
