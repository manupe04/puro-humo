import { describe, expect, it } from "vitest";
import { computeForm, computeTeamForm } from "./form";
import { estimateValue } from "./estimatedValue";
import { defaultMovePrice } from "./movePrice";
import { mostUsedFormation, parseFormation, proposeStarters, reshapeLineup } from "./formation";
import { player } from "./testPlayers";

describe("Form", () => {
  const m = (i: number, minutes: number, rating: number | null) => ({
    date: `2024-10-${String(i).padStart(2, "0")}`,
    minutes,
    rating,
  });

  it("averages ratings of the last 10 matches with 30+ minutes, scaled to 0–100", () => {
    const matches = [m(1, 90, 9), ...Array.from({ length: 10 }, (_, i) => m(i + 10, 90, 7)), m(29, 20, 3)];
    expect(computeForm(matches)).toBe(70);
  });

  it("needs at least 3 qualifying matches", () => {
    expect(computeForm([m(1, 90, 7), m(2, 90, 7), m(3, 29, 7)])).toBeNull();
  });

  it("Team form leaves out Starters without data", () => {
    expect(computeTeamForm([70, null, 80])).toBe(75);
    expect(computeTeamForm([null])).toBeNull();
  });
});

describe("Move price", () => {
  const p = player("x", { marketValue: { usd: 2e6, asOf: "2026-06-01" } });
  it("prefers Rumour fee, then Market value, then Estimated value", () => {
    expect(defaultMovePrice(p, 1e6, { playerId: "x", feeUsd: 3e6, sourceUrl: "", date: "" })).toEqual({ usd: 3e6, origin: "rumour" });
    expect(defaultMovePrice(p, 1e6)).toEqual({ usd: 2e6, origin: "marketValue" });
    expect(defaultMovePrice(player("y"), 1e6)).toEqual({ usd: 1e6, origin: "estimated" });
  });
});

describe("Estimated value", () => {
  it("rewards young regular starters in form and rounds to 25k", () => {
    const young = estimateValue({ age: 23, form: 75, recentMinutes: 900, leagueBaseUsd: 1e6 });
    const old = estimateValue({ age: 34, form: 75, recentMinutes: 900, leagueBaseUsd: 1e6 });
    const bench = estimateValue({ age: 23, form: null, recentMinutes: 0, leagueBaseUsd: 1e6 });
    expect(young).toBeGreaterThan(bench);
    expect(young).toBeGreaterThan(old);
    expect(young % 25_000).toBe(0);
    expect(estimateValue({ age: 40, form: 0, recentMinutes: 0, leagueBaseUsd: 1 })).toBe(25_000);
  });
});

describe("Formation", () => {
  it("parses predefined formations, merging midfield lines", () => {
    expect(parseFormation("4-2-3-1")).toEqual({ def: 4, mid: 5, fwd: 1, label: "4-2-3-1" });
    expect(parseFormation("4-4-3")).toBeNull();
  });

  it("picks the most-used formation, ties going to the most recent", () => {
    expect(mostUsedFormation(["4-3-3", "4-4-2", "4-4-2", "4-3-3", null])).toBe("4-3-3");
    expect(mostUsedFormation(["4-4-2", "4-4-2", "4-3-3"])).toBe("4-4-2");
  });

  it("proposes Starters by minutes and position", () => {
    const squad = [
      player("gk1", { position: "GK", recentMinutes: 900 }),
      player("gk2", { position: "GK", recentMinutes: 0 }),
      ...["d1", "d2", "d3", "d4", "d5"].map((id, i) => player(id, { position: "DEF", recentMinutes: 900 - i * 100 })),
      ...["m1", "m2", "m3"].map((id) => player(id, { position: "MID", recentMinutes: 500 })),
      player("f1", { position: "FWD", recentMinutes: 800 }),
    ];
    const lineup = proposeStarters(squad, { def: 4, mid: 4, fwd: 2 });
    expect(lineup.slice(0, 5)).toEqual(["gk1", "d1", "d2", "d3", "d4"]);
    expect(lineup.slice(5, 9).sort()).toEqual(["d5", "m1", "m2", "m3"]); // DEF fills the 4th MID slot
    expect(lineup.slice(9)).toEqual(["f1", null]);
    expect(reshapeLineup(lineup, squad, { def: 5, mid: 3, fwd: 2 })[5]).toBe("d5");
  });
});
