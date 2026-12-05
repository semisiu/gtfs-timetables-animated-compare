import { describe, expect, it } from "vitest";
import preparedTripJson from "../src/data/prepared-trip.v1.json";
import { evaluatePreparedTripAt, FIXED_TEST_TIME_SECONDS, type PreparedTripFile } from "../src/prepared-trip";
import { ReplayClock } from "../src/replay-clock";

const preparedTrip = preparedTripJson as PreparedTripFile;

describe("ReplayClock", () => {
  it("advances at 1×, pauses without moving, then resumes from the paused timestamp", () => {
    const clock = new ReplayClock(FIXED_TEST_TIME_SECONDS, 54_060, 56_160);
    clock.play(1_000);

    const movingTime = clock.currentTime(3_000);
    expect(movingTime).toBe(FIXED_TEST_TIME_SECONDS + 2);

    clock.pause(3_000);
    const pausedPosition = evaluatePreparedTripAt(preparedTrip, clock.currentTime(8_000)).vehicle;
    expect(pausedPosition).toEqual(evaluatePreparedTripAt(preparedTrip, movingTime).vehicle);

    clock.play(8_000);
    expect(clock.currentTime(9_000)).toBe(movingTime + 1);
  });

  it("seeking to a timestamp recalculates the marker from the trip schedule", () => {
    const clock = new ReplayClock(FIXED_TEST_TIME_SECONDS, 54_060, 56_160);
    clock.seek(FIXED_TEST_TIME_SECONDS + 30, 2_000);

    expect(evaluatePreparedTripAt(preparedTrip, clock.currentTime(9_000)).vehicle)
      .toEqual(evaluatePreparedTripAt(preparedTrip, FIXED_TEST_TIME_SECONDS + 30).vehicle);
  });

  it("clamps seeks and five-minute jumps to the loaded trip range", () => {
    const clock = new ReplayClock(FIXED_TEST_TIME_SECONDS, 54_060, 56_160);
    clock.seek(54_060 - 300, 0);
    expect(clock.currentTime(0)).toBe(54_060);

    clock.seek(54_060 + 300, 0);
    expect(clock.currentTime(0)).toBe(54_360);

    clock.seek(56_160 + 300, 0);
    expect(clock.currentTime(0)).toBe(56_160);
  });

  it("restores the same marker position when seeking back to the same timestamp", () => {
    const clock = new ReplayClock(FIXED_TEST_TIME_SECONDS, 54_060, 56_160);
    const expected = evaluatePreparedTripAt(preparedTrip, FIXED_TEST_TIME_SECONDS).vehicle;

    clock.seek(FIXED_TEST_TIME_SECONDS + 45, 0);
    clock.seek(FIXED_TEST_TIME_SECONDS, 100);

    expect(evaluatePreparedTripAt(preparedTrip, clock.currentTime(100)).vehicle).toEqual(expected);
  });
});
