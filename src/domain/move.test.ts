import { describe, expect, it } from "vitest";
import { moneyIn, moneyOut, type Move } from "./move";
import { balance } from "./build";
import { player } from "./testPlayers";

const p = player("tm:1");

describe("money per Move type", () => {
  it("Purchase and Release-clause purchase pay the Move price", () => {
    const m: Move = { id: "1", type: "purchase", playerId: p.id, player: p, price: { usd: 3e6, origin: "marketValue" } };
    expect(moneyOut(m)).toBe(3e6);
    expect(moneyIn(m)).toBe(0);
    expect(moneyOut({ ...m, type: "releaseClausePurchase" })).toBe(3e6);
  });

  it("Free signing costs nothing", () => {
    expect(moneyOut({ id: "1", type: "freeSigning", playerId: p.id, player: p })).toBe(0);
  });

  it("Loan in pays only the loan fee; the Purchase option is information only", () => {
    const m: Move = { id: "1", type: "loanIn", playerId: p.id, player: p, loanFeeUsd: 500_000, purchaseOptionUsd: 4e6 };
    expect(moneyOut(m)).toBe(500_000);
    expect(moneyOut({ ...m, loanFeeUsd: undefined })).toBe(0);
  });

  it("Sale receives price × Rights share (default 100%)", () => {
    const m: Move = { id: "1", type: "sale", playerId: p.id, price: { usd: 10e6, origin: "custom" } };
    expect(moneyIn(m)).toBe(10e6);
    expect(moneyIn({ ...m, rightsShare: 0.6 })).toBe(6e6);
    expect(moneyIn({ ...m, rightsShare: 1.5 })).toBe(10e6);
  });

  it("Loan out receives the optional loan fee", () => {
    expect(moneyIn({ id: "1", type: "loanOut", playerId: p.id, loanFeeUsd: 200_000 })).toBe(200_000);
    expect(moneyIn({ id: "1", type: "loanOut", playerId: p.id })).toBe(0);
  });

  it("Release pays the optional severance", () => {
    expect(moneyOut({ id: "1", type: "release", playerId: p.id, severanceUsd: 300_000 })).toBe(300_000);
    expect(moneyIn({ id: "1", type: "release", playerId: p.id })).toBe(0);
  });
});

describe("Balance", () => {
  const moves: Move[] = [
    { id: "a", type: "sale", playerId: "x", price: { usd: 8e6, origin: "marketValue" }, rightsShare: 0.5 },
    { id: "b", type: "purchase", playerId: p.id, player: p, price: { usd: 2.5e6, origin: "custom" } },
    { id: "c", type: "release", playerId: "y", severanceUsd: 100_000 },
  ];

  it("is incoming minus outgoing money", () => {
    expect(balance(moves)).toEqual({ in: 4e6, out: 2.6e6, balance: 1.4e6 });
  });

  it("adds the Starting budget", () => {
    expect(balance(moves, 1e6).balance).toBe(2.4e6);
  });
});
