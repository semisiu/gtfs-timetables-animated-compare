import { describe, expect, it } from "vitest";
import { evaluateTripAt, type ShapePoint, type TripStop } from "../src/trip-playback";

const shape: ShapePoint[] = [
  { lat: 52.0, lon: 21.0, distance: 0 },
  { lat: 52.005, lon: 21.005, distance: 1 },
  { lat: 52.01, lon: 21.01, distance: 2 },
  { lat: 52.015, lon: 21.005, distance: 3 },
  { lat: 52.02, lon: 21.0, distance: 4 },
];
const stops: TripStop[] = [
  { stopId: "oak", arrival: 28_800, departure: 28_800, shapeDistance: 0, lat: 52, lon: 21 },
  { stopId: "central", arrival: 29_100, departure: 29_280, shapeDistance: 2, lat: 52.01, lon: 21.01 },
  { stopId: "river", arrival: 29_580, departure: 29_580, shapeDistance: 4, lat: 52.02, lon: 21 },
];

describe("evaluateTripAt", () => {
  it("hides the vehicle before and after the trip while keeping its three stop markers", () => {
    const before = evaluateTripAt(28_799, stops, shape);
    const after = evaluateTripAt(29_581, stops, shape);
    expect(before.state).toBe("pre-departure");
    expect(before.vehicle).toBeNull();
    expect(after.state).toBe("outside");
    expect(after.vehicle).toBeNull();
    expect(before.visibleStops).toHaveLength(3);
  });

  it("moves the marker along the curved shape", () => {
    const frame = evaluateTripAt(29_355, stops, shape);
    expect(frame.state).toBe("moving");
    expect(frame.vehicle).toEqual({ lat: 52.0125, lon: 21.0075 });
    expect(evaluateTripAt(29_355, stops, shape).vehicle).toEqual(frame.vehicle);
  });

  it("holds the marker at Central Square through its scheduled wait", () => {
    const frame = evaluateTripAt(29_200, stops, shape);
    expect(frame.state).toBe("waiting");
    expect(frame.vehicle).toEqual({ lat: 52.01, lon: 21.01 });
  });

  it("reports the trip end at the final arrival", () => {
    const frame = evaluateTripAt(29_580, stops, shape);
    expect(frame.state).toBe("trip-end");
    expect(frame.vehicle).toEqual({ lat: 52.02, lon: 21 });
  });
});
