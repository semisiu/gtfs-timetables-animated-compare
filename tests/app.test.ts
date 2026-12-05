import { describe, expect, it } from "vitest";
import { renderApp } from "../src/app";
import { matchStopsToShape, resolveActiveServiceIds } from "../scripts/import-gtfs.mjs";

describe("scheduled replay view", () => {
  it("shows the replay time, timeline, and five-minute jump controls", () => {
    expect(renderApp()).toContain("<h1>Scheduled replay</h1>");
    expect(renderApp()).toContain('id="replay-timeline"');
    expect(renderApp()).toContain('id="jump-back"');
    expect(renderApp()).toContain('id="jump-forward"');
    expect(renderApp()).toContain('id="playback-speed"');
    expect(renderApp()).toContain('value="10">10×</option>');
    expect(renderApp()).not.toContain("line selector");
  });
});

describe("resolveActiveServiceIds", () => {
  const weekdayCalendar = {
    service_id: "weekday",
    monday: "1", tuesday: "1", wednesday: "1", thursday: "1", friday: "1", saturday: "0", sunday: "0",
    start_date: "20260101", end_date: "20261231",
  };

  it("includes a normally scheduled weekday service", () => {
    expect(resolveActiveServiceIds("2026-12-04", [weekdayCalendar])).toEqual(["weekday"]);
  });

  it("applies added and removed service exceptions", () => {
    expect(resolveActiveServiceIds("20261205", [weekdayCalendar], [
      { service_id: "special", date: "20261205", exception_type: "1" },
    ])).toEqual(["special"]);
    expect(resolveActiveServiceIds("20261204", [weekdayCalendar], [
      { service_id: "weekday", date: "20261204", exception_type: "2" },
    ])).toEqual([]);
  });

  it("resolves an exceptions-only feed", () => {
    expect(resolveActiveServiceIds("20261205", [], [
      { service_id: "event", date: "20261205", exception_type: "1" },
    ])).toEqual(["event"]);
  });
});

describe("matchStopsToShape", () => {
  it("uses valid stop and shape distances for the curved fixture", () => {
    const shape = [
      { shape_pt_lat: "52.000", shape_pt_lon: "21.000", shape_dist_traveled: "0" },
      { shape_pt_lat: "52.005", shape_pt_lon: "21.005", shape_dist_traveled: "1" },
      { shape_pt_lat: "52.010", shape_pt_lon: "21.010", shape_dist_traveled: "2" },
      { shape_pt_lat: "52.015", shape_pt_lon: "21.005", shape_dist_traveled: "3" },
      { shape_pt_lat: "52.020", shape_pt_lon: "21.000", shape_dist_traveled: "4" },
    ];
    const stops = [
      { stop_id: "a", shape_dist_traveled: "0" },
      { stop_id: "b", shape_dist_traveled: "2" },
      { stop_id: "c", shape_dist_traveled: "4" },
    ];
    expect(matchStopsToShape(stops, shape).map((stop) => stop.matchedShapeDistance)).toEqual([0, 2, 4]);
  });

  it("keeps later loop stops on later shape segments when matching by position", () => {
    const shape = [
      { shape_pt_lat: "0", shape_pt_lon: "0" },
      { shape_pt_lat: "0", shape_pt_lon: "1" },
      { shape_pt_lat: "1", shape_pt_lon: "1" },
      { shape_pt_lat: "0", shape_pt_lon: "0" },
    ];
    const stops = [
      { stop_lat: "0", stop_lon: "0" },
      { stop_lat: "1", stop_lon: "1" },
      { stop_lat: "0", stop_lon: "0" },
    ];
    const matches = matchStopsToShape(stops, shape);
    expect(matches.map((stop) => stop.matchedShapePointIndex)).toEqual([0, 2, 3]);
    expect(matches.map((stop) => stop.matchedShapeDistance)).toEqual([null, null, null]);
  });
});
