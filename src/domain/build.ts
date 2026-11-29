import { computeTeamForm } from "./form";
import { isValidFormation, type Formation } from "./formation";
import { isIncoming, moneyIn, moneyOut, type LoanOutMove, type Move } from "./move";
import type { Player } from "./player";
import { canShare, checkSquadRules, type RuleResult, type SquadRulesConfig } from "./squadRules";

export const BUILD_VERSION = 1;

/** What the user creates and shares: one Club, its Moves, the resulting squad and Formation. */
export interface Build {
  v: typeof BUILD_VERSION;
  name?: string;
  leagueId: string;
  season: number;
  clubId: string;
  moves: Move[];
  formation: Formation;
  /** 11 slots in formation order (GK, DEF…, MID…, FWD…); null = empty slot. */
  lineup: (string | null)[];
  /** Head coach name override; undefined = the real one. */
  headCoach?: string;
  startingBudgetUsd?: number;
  /** Player ids the user marked as naturalised (no Foreign slot). */
  naturalised: string[];
  /** Yearly Salary per player id, USD. */
  salaries: Record<string, number>;
  createdAt: string;
}

export interface BuildContext {
  realSquad: Player[];
  rules: SquadRulesConfig;
  /** Value used for a Player in Squad value: Market value, otherwise Estimated value. */
  valueOf: (player: Player) => number;
  /** Starters of the Real squad, used for the Team form comparison. */
  realLineup: (string | null)[];
}

export interface BuildSummary {
  squad: Player[];
  starters: (Player | null)[];
  substitutes: Player[];
  signings: Move[];
  departures: Move[];
  moneyInUsd: number;
  moneyOutUsd: number;
  balanceUsd: number;
  squadValueUsd: number;
  realSquadValueUsd: number;
  teamForm: number | null;
  realTeamForm: number | null;
  totalSalaryUsd: number | null;
  rules: RuleResult[];
  shareable: boolean;
}

/** The squad after applying every Move to the Real squad. */
export function resultingSquad(realSquad: Player[], moves: Move[]): Player[] {
  const leaving = new Set(moves.filter((m) => !isIncoming(m)).map((m) => m.playerId));
  const squad = realSquad.filter((p) => !leaving.has(p.id));
  const present = new Set(squad.map((p) => p.id));
  for (const m of moves) {
    if (isIncoming(m) && !present.has(m.player.id)) {
      squad.push(m.player);
      present.add(m.player.id);
    }
  }
  return squad;
}

export function balance(moves: Move[], startingBudgetUsd = 0): { in: number; out: number; balance: number } {
  const totalIn = moves.reduce((s, m) => s + moneyIn(m), 0);
  const totalOut = moves.reduce((s, m) => s + moneyOut(m), 0);
  return { in: totalIn, out: totalOut, balance: startingBudgetUsd + totalIn - totalOut };
}

export function squadValue(squad: Player[], valueOf: (p: Player) => number): number {
  return squad.reduce((s, p) => s + valueOf(p), 0);
}

function lineupPlayers(lineup: (string | null)[], squad: Player[]): (Player | null)[] {
  const byId = new Map(squad.map((p) => [p.id, p]));
  return lineup.map((id) => (id ? (byId.get(id) ?? null) : null));
}

export function summarizeBuild(build: Build, ctx: BuildContext): BuildSummary {
  const squad = resultingSquad(ctx.realSquad, build.moves);
  const starters = lineupPlayers(build.lineup, squad);
  const starterIds = starters.filter((p): p is Player => !!p).map((p) => p.id);
  const starterSet = new Set(starterIds);
  const money = balance(build.moves, build.startingBudgetUsd ?? 0);

  const realById = new Map(ctx.realSquad.map((p) => [p.id, p]));
  const loansOut = build.moves
    .filter((m): m is LoanOutMove => m.type === "loanOut")
    .map((move) => ({ move, player: realById.get(move.playerId) }))
    .filter((x): x is { move: LoanOutMove; player: Player } => !!x.player);

  const rules = checkSquadRules(ctx.rules, {
    squad,
    starterIds,
    loansOut,
    naturalised: new Set(build.naturalised),
  });

  const squadIds = new Set(squad.map((p) => p.id));
  const salaries = Object.entries(build.salaries).filter(([id, v]) => squadIds.has(id) && v > 0);

  return {
    squad,
    starters,
    substitutes: squad.filter((p) => !starterSet.has(p.id)),
    signings: build.moves.filter(isIncoming),
    departures: build.moves.filter((m) => !isIncoming(m)),
    moneyInUsd: money.in,
    moneyOutUsd: money.out,
    balanceUsd: money.balance,
    squadValueUsd: squadValue(squad, ctx.valueOf),
    realSquadValueUsd: squadValue(ctx.realSquad, ctx.valueOf),
    teamForm: computeTeamForm(starters.filter((p): p is Player => !!p).map((p) => p.form)),
    realTeamForm: computeTeamForm(
      lineupPlayers(ctx.realLineup, ctx.realSquad)
        .filter((p): p is Player => !!p)
        .map((p) => p.form),
    ),
    totalSalaryUsd: salaries.length ? salaries.reduce((s, [, v]) => s + v, 0) : null,
    rules,
    shareable: canShare(rules) && isValidFormation(build.formation),
  };
}

/** Removes lineup entries that are no longer in the squad (e.g. after a Departure). */
export function cleanLineup(lineup: (string | null)[], squad: Player[]): (string | null)[] {
  const ids = new Set(squad.map((p) => p.id));
  return lineup.map((id) => (id && ids.has(id) ? id : null));
}
