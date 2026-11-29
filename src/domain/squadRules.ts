import type { LoanOutMove } from "./move";
import type { Player } from "./player";

export type RuleSeverity = "error" | "warning";

export type SquadRule =
  | { kind: "maxForeignRegistered"; limit: number; severity: RuleSeverity; unverified?: boolean }
  | { kind: "maxForeignMatchday"; limit: number; severity: RuleSeverity; unverified?: boolean }
  | { kind: "maxLoanedOutAbroad"; limit: number; severity: RuleSeverity; unverified?: boolean }
  | { kind: "maxSquadSize"; limit: number; severity: RuleSeverity; unverified?: boolean }
  | { kind: "minGoalkeepers"; limit: number; severity: RuleSeverity; unverified?: boolean };

export interface SquadRulesConfig {
  leagueId: string;
  season: number;
  rules: SquadRule[];
  /** A foreigner loaned abroad for at least this many months does not take a foreign slot. */
  foreignLoanAbroadExemptMonths?: number;
  /** Citizenship that never counts against the foreign cap. */
  homeCountry: string;
}

export interface RuleResult {
  kind: SquadRule["kind"];
  severity: RuleSeverity;
  unverified: boolean;
  ok: boolean;
  count: number;
  limit: number;
  /** How far over (or under, for minimums) the limit the Build is; 0 when ok. */
  excess: number;
}

export interface SquadRulesInput {
  squad: Player[];
  starterIds: string[];
  loansOut: { move: LoanOutMove; player: Player }[];
  naturalised: Set<string>;
}

/** Foreign slot: a Player without home citizenship who has not been marked naturalised. */
export function takesForeignSlot(player: Player, homeCountry: string, naturalised: Set<string>): boolean {
  if (naturalised.has(player.id)) return false;
  if (player.citizenships.length === 0) return false;
  return !player.citizenships.some((c) => c.toLowerCase() === homeCountry.toLowerCase());
}

export function checkSquadRules(config: SquadRulesConfig, input: SquadRulesInput): RuleResult[] {
  const foreign = (p: Player) => takesForeignSlot(p, config.homeCountry, input.naturalised);
  const exempt = config.foreignLoanAbroadExemptMonths;
  return config.rules.map((rule) => {
    let count = 0;
    switch (rule.kind) {
      case "maxForeignRegistered": {
        const inSquad = input.squad.filter(foreign).length;
        const loanedStillCounting = input.loansOut.filter(
          ({ move, player }) =>
            foreign(player) &&
            !(exempt !== undefined && move.abroad && (move.durationMonths ?? 0) >= exempt),
        ).length;
        count = inSquad + loanedStillCounting;
        break;
      }
      case "maxForeignMatchday":
        // Applies to the whole squad (Starters and Substitutes), not only the eleven.
        count = input.squad.filter(foreign).length;
        break;
      case "maxLoanedOutAbroad":
        count = input.loansOut.filter(({ move }) => move.abroad).length;
        break;
      case "maxSquadSize":
        count = input.squad.length;
        break;
      case "minGoalkeepers":
        count = input.squad.filter((p) => p.position === "GK").length;
        break;
    }
    const isMin = rule.kind === "minGoalkeepers";
    const excess = isMin ? Math.max(0, rule.limit - count) : Math.max(0, count - rule.limit);
    return {
      kind: rule.kind,
      severity: rule.severity,
      unverified: !!rule.unverified,
      ok: excess === 0,
      count,
      limit: rule.limit,
      excess,
    };
  });
}

/** A Build can be shared only when no error-severity rule fails. */
export function canShare(results: RuleResult[]): boolean {
  return results.every((r) => r.ok || r.severity !== "error");
}
