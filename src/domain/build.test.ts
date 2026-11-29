import { describe, expect, it } from "vitest";
import { resultingSquad, summarizeBuild, type Build, type BuildContext } from "./build";
import { decodeBuild, encodeBuild } from "./buildCodec";
import type { SquadRulesConfig } from "./squadRules";
import { player } from "./testPlayers";

const real = [
  player("a", { position: "GK", form: 70, marketValue: { usd: 1e6, asOf: "2026-06-01" } }),
  player("b", { position: "DEF", form: 60, marketValue: { usd: 2e6, asOf: "2026-06-01" } }),
  player("c", { position: "FWD", form: null }),
];
const newcomer = player("tm:9", { position: "FWD", form: 80, marketValue: { usd: 5e6, asOf: "2026-06-01" } });
const rules: SquadRulesConfig = { leagueId: "x", season: 2026, homeCountry: "Argentina", rules: [] };
const ctx: BuildContext = {
  realSquad: real,
  rules,
  valueOf: (p) => p.marketValue?.usd ?? 100_000,
  realLineup: ["a", "b", "c"],
};

function build(overrides: Partial<Build> = {}): Build {
  return {
    v: 1,
    leagueId: "x",
    season: 2026,
    clubId: "1",
    moves: [],
    formation: { def: 4, mid: 3, fwd: 3 },
    lineup: ["a", "b", "c"],
    naturalised: [],
    salaries: {},
    createdAt: "2026-11-29T00:00:00Z",
    ...overrides,
  };
}

describe("resultingSquad", () => {
  it("removes Departures and adds Signings", () => {
    const squad = resultingSquad(real, [
      { id: "1", type: "sale", playerId: "c", price: { usd: 1, origin: "custom" } },
      { id: "2", type: "freeSigning", playerId: newcomer.id, player: newcomer },
    ]);
    expect(squad.map((p) => p.id)).toEqual(["a", "b", "tm:9"]);
  });
});

describe("summarizeBuild", () => {
  it("compares Squad value and Team form with the Real squad", () => {
    const s = summarizeBuild(
      build({
        moves: [
          { id: "1", type: "sale", playerId: "c", price: { usd: 1e6, origin: "custom" } },
          { id: "2", type: "purchase", playerId: newcomer.id, player: newcomer, price: { usd: 4e6, origin: "custom" } },
        ],
        lineup: ["a", "b", "tm:9"],
      }),
      ctx,
    );
    expect(s.realSquadValueUsd).toBe(3.1e6);
    expect(s.squadValueUsd).toBe(8e6);
    expect(s.realTeamForm).toBe(65); // c has no data and is left out
    expect(s.teamForm).toBe(70);
    expect(s.balanceUsd).toBe(-3e6);
    expect(s.substitutes).toEqual([]);
  });

  it("shows total salaries only when some were entered", () => {
    expect(summarizeBuild(build(), ctx).totalSalaryUsd).toBeNull();
    expect(summarizeBuild(build({ salaries: { a: 100, b: 50, gone: 999 } }), ctx).totalSalaryUsd).toBe(150);
  });
});

describe("buildCodec", () => {
  it("round-trips a Build through the share link encoding", () => {
    const b = build({ moves: [{ id: "2", type: "freeSigning", playerId: newcomer.id, player: newcomer }], name: "Ñandú ⚽" });
    const code = encodeBuild(b);
    expect(code).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(decodeBuild(code)).toEqual(b);
  });

  it("rejects garbage", () => {
    expect(decodeBuild("not-a-build")).toBeNull();
  });
});
