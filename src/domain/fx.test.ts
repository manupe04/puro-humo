import { describe, expect, it } from "vitest";
import { rateOn } from "./fx";

describe("rateOn", () => {
  const rates = { "2026-05-22": 1.1595, "2026-05-25": 1.1643 };
  it("uses the day's rate, or the last published one before it", () => {
    expect(rateOn(rates, "2026-05-22")).toBe(1.1595);
    expect(rateOn(rates, "2026-05-24T10:00:00")).toBe(1.1595);
    expect(rateOn(rates, "2026-06-30")).toBe(1.1643);
  });
  it("falls back to the earliest rate for older dates and null without data", () => {
    expect(rateOn(rates, "2001-01-01")).toBe(1.1595);
    expect(rateOn({}, "2026-01-01")).toBeNull();
  });
});
