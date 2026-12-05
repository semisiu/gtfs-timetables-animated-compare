import { describe, expect, it } from "vitest";
import preparedTripJson from "../src/data/prepared-trip.v1.json";
import preparedTripsJson from "../src/data/prepared-trips.v1.json";
import {
  evaluatePreparedTripAt,
  evaluatePreparedTripsAt,
  FIXED_TEST_TIME_SECONDS,
  prepareTripPlaybackData,
  type PreparedTripFile,
  type PreparedTripsFile,
} from "../src/prepared-trip";

const preparedTrip = preparedTripJson as PreparedTripFile;
const preparedTrips = preparedTripsJson as PreparedTripsFile;

describe("prepared trip replay", () => {
  it("places the fixed test time marker at the fixture's interpolated route position", () => {
    const frame = evaluatePreparedTripAt(preparedTrip, FIXED_TEST_TIME_SECONDS);
    const { shape, stops } = prepareTripPlaybackData(preparedTrip);
    const from = stops[0];
    const to = stops[1];
    const progress = (FIXED_TEST_TIME_SECONDS - from.departure) / (to.arrival - from.departure);
    const expectedDistance = from.shapeDistance + (to.shapeDistance - from.shapeDistance) * progress;
    let endIndex = shape.findIndex((point) => point.distance >= expectedDistance);
    if (endIndex < 1) endIndex = 1;
    const start = shape[endIndex - 1];
    const end = shape[endIndex];
    const fraction = (expectedDistance - start.distance) / (end.distance - start.distance);

    expect(frame.state).toBe("moving");
    expect(frame.vehicle).toEqual({
      lat: start.lat + (end.lat - start.lat) * fraction,
      lon: start.lon + (end.lon - start.lon) * fraction,
    });
  });

  it("moves to the position described by the fixture when test time changes", () => {
    const atInitialTime = evaluatePreparedTripAt(preparedTrip, FIXED_TEST_TIME_SECONDS).vehicle;
    const earlier = evaluatePreparedTripAt(preparedTrip, FIXED_TEST_TIME_SECONDS + 30).vehicle;

    expect(earlier).not.toEqual(atInitialTime);
  });
});

describe("overlapping trips on one service date", () => {
  it("shows two vehicle markers while both trips are active", () => {
    expect(preparedTrips.serviceDate).toBe("2026-12-03");
    expect(preparedTrips.trips.map((trip) => trip.trip.serviceId)).toEqual(["weekday", "weekday"]);
    expect(evaluatePreparedTripsAt(preparedTrips, 29_160).map(({ tripId }) => tripId))
      .toEqual(["trip-1", "trip-2"]);
  });

  it("removes a trip marker after that trip finishes", () => {
    expect(evaluatePreparedTripsAt(preparedTrips, 29_640).map(({ tripId }) => tripId)).toEqual(["trip-2"]);
    expect(evaluatePreparedTripsAt(preparedTrips, 29_761)).toEqual([]);
  });
});

