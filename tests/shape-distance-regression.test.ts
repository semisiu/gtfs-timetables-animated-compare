import { describe, expect, it } from "vitest";
import trip76891FixtureJson from "./fixtures/trip-76891-first-segment.json";
import { prepareTripPlaybackData, type PreparedTripFile } from "../src/prepared-trip";
import { evaluateTripAt } from "../src/trip-playback";
import type { TripFrame } from "../src/trip-playback";
import { ReplayClock } from "../src/replay-clock";

describe("shape distance fallback regression", () => {
  it("moves by geographic distance when raw shape distances are missing", () => {
    const longitudeDegreesPerMetre = 180 / (Math.PI * 6_371_000);
    const fixture: PreparedTripFile = {
      schemaVersion: 1,
      serviceDate: "2026-12-03",
      trip: { tripId: "distance-regression", routeId: "r1", serviceId: "s1", shapeId: "shape-1" },
      stops: [
        {
          stopId: "start", name: "Start", sequence: 1,
          arrivalSeconds: 0, departureSeconds: 0, shapeDistance: 0, lat: 0, lon: 0,
        },
        {
          stopId: "end", name: "End", sequence: 2,
          arrivalSeconds: 110, departureSeconds: 110, shapeDistance: 2,
          lat: 0, lon: 110 * longitudeDegreesPerMetre,
        },
      ],
      shape: [
        { lat: 0, lon: 0, distance: null },
        { lat: 0, lon: 10 * longitudeDegreesPerMetre, distance: null },
        { lat: 0, lon: 110 * longitudeDegreesPerMetre, distance: null },
      ],
    };
    const { shape, stops } = prepareTripPlaybackData(fixture);
    const frame = evaluateTripAt(55, stops, shape);
    const longitudeRadians = (frame.vehicle!.lon - shape[0].lon) * Math.PI / 180;
    const distanceFromStart = 2 * 6_371_000 * Math.atan2(
      Math.abs(Math.sin(longitudeRadians / 2)),
      Math.sqrt(1 - Math.sin(longitudeRadians / 2) ** 2),
    );

    expect(frame.state).toBe("moving");
    expect(distanceFromStart).toBeCloseTo(55, 0);
  });

  it("replays trip 76891's 07:09–07:11 segment smoothly at 10×", () => {
    const fixtureTrip = trip76891FixtureJson as PreparedTripFile;
    const { shape, stops } = prepareTripPlaybackData(fixtureTrip);
    const departure = 7 * 3600 + 9 * 60;
    const arrival = 7 * 3600 + 11 * 60;
    const clock = new ReplayClock(departure, departure, arrival);
    clock.setSpeed(10, 0);
    clock.play(0);

    const positions: Array<{ lat: number; lon: number }> = [];
    for (let wallTime = 0; wallTime <= 12_000; wallTime += 100) {
      const time = clock.currentTime(wallTime);
      const frame = evaluateTripAt(time, stops, shape);
      expect(frame.vehicle).not.toBeNull();
      positions.push(frame.vehicle!);
    }

    const radians = (degrees: number) => degrees * Math.PI / 180;
    const metresBetween = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) => {
      const latA = radians(a.lat);
      const latB = radians(b.lat);
      const deltaLat = latB - latA;
      const deltaLon = radians(b.lon - a.lon);
      const haversine = Math.sin(deltaLat / 2) ** 2 +
        Math.cos(latA) * Math.cos(latB) * Math.sin(deltaLon / 2) ** 2;
      return 6_371_000 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
    };
    const stepDistances = positions.slice(1).map((position, index) => metresBetween(positions[index], position));
    expect(Math.min(...stepDistances)).toBeGreaterThan(4);
    expect(Math.max(...stepDistances)).toBeLessThan(6);
  });
});
