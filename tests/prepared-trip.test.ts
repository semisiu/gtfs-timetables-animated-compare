import { describe, expect, it } from "vitest";
import preparedTripJson from "../src/data/prepared-trip.v1.json";
import { evaluatePreparedTripAt, FIXED_TEST_TIME_SECONDS, type PreparedTripFile } from "../src/prepared-trip";

const preparedTrip = preparedTripJson as PreparedTripFile;

describe("prepared trip replay", () => {
  it("places the fixed test time marker at the fixture's interpolated route position", () => {
    const frame = evaluatePreparedTripAt(preparedTrip, FIXED_TEST_TIME_SECONDS);
    const first = preparedTrip.shape[11];
    const second = preparedTrip.shape[12];

    expect(frame.state).toBe("moving");
    expect(frame.vehicle).toEqual({
      lat: (first.lat + second.lat) / 2,
      lon: (first.lon + second.lon) / 2,
    });
  });

  it("moves to the position described by the fixture when test time changes", () => {
    const atInitialTime = evaluatePreparedTripAt(preparedTrip, FIXED_TEST_TIME_SECONDS).vehicle;
    const earlier = evaluatePreparedTripAt(preparedTrip, FIXED_TEST_TIME_SECONDS + 30).vehicle;

    expect(earlier).not.toEqual(atInitialTime);
  });
});
