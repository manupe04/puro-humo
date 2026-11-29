import type { SquadRulesConfig } from "@/domain/squadRules";
import lp2024 from "./liga-profesional-2024.json";
import lp2026 from "./liga-profesional-2026.json";

/**
 * Squad rules per league and season. The 2024 file reuses the 2026 rules so the app can
 * be developed against 2024 data; it is not the official 2024 regulation.
 */
const ALL = [lp2024, lp2026] as SquadRulesConfig[];

export function getSquadRules(leagueId: string, season: number): SquadRulesConfig {
  return (
    ALL.find((r) => r.leagueId === leagueId && r.season === season) ?? {
      leagueId,
      season,
      homeCountry: "Argentina",
      rules: [],
    }
  );
}
