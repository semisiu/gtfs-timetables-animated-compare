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

  it("advances ten timetable seconds over two wall seconds at 5×", () => {
    const clock = new ReplayClock(FIXED_TEST_TIME_SECONDS, 54_060, 56_160);
    clock.setSpeed(5, 0);
    clock.play(0);

    expect(clock.currentTime(2_000)).toBe(FIXED_TEST_TIME_SECONDS + 10);
  });

  it("does not move the playhead when speed changes by itself", () => {
    const clock = new ReplayClock(FIXED_TEST_TIME_SECONDS, 54_060, 56_160);
    const timeBefore = clock.currentTime(1_000);

    clock.setSpeed(5, 1_000);

    expect(clock.currentTime(1_000)).toBe(timeBefore);

    clock.play(2_000);
    const playingTimeBefore = clock.currentTime(3_000);
    clock.setSpeed(2, 3_000);
    expect(clock.currentTime(3_000)).toBe(playingTimeBefore);
    expect(clock.currentTime(4_000)).toBe(playingTimeBefore + 2);
  });

  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY])("rejects invalid speed %s", (speed) => {
    const clock = new ReplayClock(FIXED_TEST_TIME_SECONDS, 54_060, 56_160);
    expect(() => clock.setSpeed(speed, 0)).toThrow("Playback speed must be a positive finite number");
  });
});
