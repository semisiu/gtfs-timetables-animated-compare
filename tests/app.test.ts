import { describe, expect, it } from "vitest";
import { renderApp } from "../src/app";
import { resolveActiveServiceIds } from "../scripts/import-gtfs.mjs";

describe("welcome page", () => {
  it("shows the public transport timetable player title", () => {
    expect(renderApp()).toContain("<h1>Public Transport Timetable Player</h1>");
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
