import { describe, expect, it } from "vitest";
import { gtfsTimeToSeconds } from "../src/gtfs-time";

describe("gtfsTimeToSeconds", () => {
  it.each([
    ["08:15:00", 29_700],
    ["24:00:00", 86_400],
    ["25:15:00", 90_900],
  ] as const)("converts %s without wrapping", (time, expected) => {
    expect(gtfsTimeToSeconds(time)).toBe(expected);
  });

  it("rejects invalid input", () => {
    expect(() => gtfsTimeToSeconds("08:75:00")).toThrow("Invalid GTFS time");
  });
});
