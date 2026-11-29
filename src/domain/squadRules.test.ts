import { describe, expect, it } from "vitest";
import { canShare, checkSquadRules, takesForeignSlot, type SquadRulesConfig } from "./squadRules";
import type { LoanOutMove } from "./move";
import { player } from "./testPlayers";

const config: SquadRulesConfig = {
  leagueId: "liga-profesional",
  season: 2026,
  homeCountry: "Argentina",
  foreignLoanAbroadExemptMonths: 12,
  rules: [
    { kind: "maxForeignRegistered", limit: 2, severity: "error" },
    { kind: "maxForeignMatchday", limit: 1, severity: "error" },
    { kind: "maxLoanedOutAbroad", limit: 1, severity: "error" },
    { kind: "minGoalkeepers", limit: 2, severity: "warning", unverified: true },
  ],
};

const uru = (id: string) => player(id, { citizenships: ["Uruguay"] });

describe("Foreign slot", () => {
  it("does not apply to players with Argentine citizenship, even dual", () => {
    expect(takesForeignSlot(player("a", { citizenships: ["Paraguay", "Argentina"] }), "Argentina", new Set())).toBe(false);
    expect(takesForeignSlot(uru("b"), "Argentina", new Set())).toBe(true);
  });

  it("can be removed by marking the player as naturalised", () => {
    expect(takesForeignSlot(uru("b"), "Argentina", new Set(["b"]))).toBe(false);
  });
});

describe("checkSquadRules", () => {
  it("reports how many foreigners are too many", () => {
    const squad = [uru("1"), uru("2"), uru("3"), player("gk", { position: "GK" })];
    const r = checkSquadRules(config, { squad, starterIds: [], loansOut: [], naturalised: new Set() });
    const foreign = r.find((x) => x.kind === "maxForeignRegistered")!;
    expect(foreign).toMatchObject({ ok: false, count: 3, excess: 1 });
    expect(canShare(r)).toBe(false);
  });

  it("counts foreigners loaned out domestically but not those loaned abroad for a year or more", () => {
    const loan = (id: string, abroad: boolean, months: number) => ({
      move: { id, type: "loanOut", playerId: id, abroad, durationMonths: months } as LoanOutMove,
      player: uru(id),
    });
    const r = checkSquadRules(config, {
      squad: [uru("1")],
      starterIds: [],
      loansOut: [loan("2", false, 12), loan("3", true, 12), loan("4", true, 6)],
      naturalised: new Set(),
    });
    expect(r.find((x) => x.kind === "maxForeignRegistered")!.count).toBe(3);
    expect(r.find((x) => x.kind === "maxLoanedOutAbroad")).toMatchObject({ count: 2, excess: 1 });
  });

  it("limits foreigners in the whole squad, starters or not", () => {
    const r = checkSquadRules(config, {
      squad: [uru("1"), uru("2")],
      starterIds: [],
      loansOut: [],
      naturalised: new Set(),
    });
    expect(r.find((x) => x.kind === "maxForeignMatchday")).toMatchObject({ count: 2, excess: 1 });
  });

  it("treats unverified rules as warnings that do not block sharing", () => {
    const r = checkSquadRules(config, { squad: [player("x")], starterIds: [], loansOut: [], naturalised: new Set() });
    expect(r.find((x) => x.kind === "minGoalkeepers")).toMatchObject({ ok: false, excess: 2, unverified: true });
    expect(canShare(r)).toBe(true);
  });
});
