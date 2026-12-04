import { describe, expect, it } from "vitest";
import { renderApp } from "../src/app";

describe("welcome page", () => {
  it("shows the public transport timetable player title", () => {
    expect(renderApp()).toContain("<h1>Public Transport Timetable Player</h1>");
  });
});
