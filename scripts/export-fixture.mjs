#!/usr/bin/env node
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { importGtfs } from "./import-gtfs.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const feedDir = path.resolve(process.argv[2] ?? path.join(root, "tests/fixtures/synthetic-feed"));
const outputPath = path.join(root, "src/data/prepared-trip.v1.json");

function gtfsTimeToSeconds(value, field) {
  const match = /^(\d+):([0-5]\d):([0-5]\d)$/.exec(value ?? "");
  if (!match) throw new Error(`Invalid ${field} GTFS time: ${value}`);
  return Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]);
}

try {
  const { stopTimes, shapePoints, trips } = await importGtfs(feedDir);
  const trip = trips[0];
  if (!trip) throw new Error("Feed has no trips to export");

  const rows = stopTimes.filter((stop) => stop.trip_id === trip.trip_id);
  const shape = shapePoints
    .filter((point) => point.shape_id === trip.shape_id)
    .map((point) => ({
      lat: Number(point.shape_pt_lat),
      lon: Number(point.shape_pt_lon),
      distance: Number(point.shape_dist_traveled),
    }));
  if (!rows.length) throw new Error(`Trip ${trip.trip_id} has no stop times`);
  if (!shape.length) throw new Error(`Trip ${trip.trip_id} has no prepared shape`);

  const data = {
    schemaVersion: 1,
    serviceDate: "2026-12-04",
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
      shapeDistance: stop.matchedShapeDistance,
      lat: Number(stop.stop_lat),
      lon: Number(stop.stop_lon),
    })),
    shape,
  };

  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(outputPath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  process.stdout.write(`Wrote ${path.relative(root, outputPath)}\n`);
} catch (error) {
  process.stderr.write(`Fixture export failed: ${error.message}\n`);
  process.exitCode = 1;
}
