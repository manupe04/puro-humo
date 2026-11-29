/** Contract of the static JSON files the data layer writes to public/data. */
import type { Player } from "@/domain/player";

export type SquadSource = "api-football" | "transfermarkt";

export interface DataIndex {
  generatedAt: string;
  leagues: {
    id: string;
    name: string;
    seasons: { season: number; asOf: string; source: SquadSource; clubCount: number }[];
  }[];
}

export interface ClubSummary {
  id: string;
  name: string;
}

export interface LeagueFile {
  leagueId: string;
  season: number;
  asOf: string;
  source: SquadSource;
  estimatedValueBaseUsd: number;
  clubs: ClubSummary[];
}

export interface ClubFile {
  leagueId: string;
  season: number;
  asOf: string;
  source: SquadSource;
  club: ClubSummary;
  headCoach: string | null;
  /** Most-used formation over the last 10 matches, e.g. "4-4-2". */
  formation: string | null;
  players: Player[];
}

/**
 * Players from any covered league, for incoming Moves. Compact tuples to keep the file small:
 * [id, name, position, birthDate, citizenships ("|"-joined), valueUsd, valueAsOf, clubName, leagueName, contractEnd]
 */
export type MarketRow = [string, string, Player["position"], string, string, number, string, string, string, string];

export interface MarketFile {
  asOf: string;
  players: MarketRow[];
}

export function marketRowToPlayer(r: MarketRow): Player {
  return {
    id: r[0],
    name: r[1],
    position: r[2],
    birthDate: r[3] || undefined,
    citizenships: r[4] ? r[4].split("|") : [],
    marketValue: r[5] ? { usd: r[5], asOf: r[6] } : undefined,
    clubName: r[7] || undefined,
    leagueName: r[8] || undefined,
    contractEnd: r[9] || undefined,
    form: null,
    recentMinutes: 0,
  };
}
