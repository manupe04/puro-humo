/** Leagues the app can load. Add a league or season here and run the data layer. */
export interface LeagueConfig {
  /** Our own stable id, used in URLs and file names. */
  id: string;
  name: string;
  /** API-Football league id. */
  apiFootballId: number;
  /** Transfermarkt competition code in dcaribou/transfermarkt-datasets, if covered. */
  transfermarktCompetition: string | null;
  seasons: LeagueSeason[];
  /** Base for the Estimated value formula, USD. */
  estimatedValueBaseUsd: number;
}

export interface LeagueSeason {
  season: number;
  /**
   * Where the Real squad comes from. "transfermarkt" is the interim source used while
   * API-Football data for the season is not cached (no Form without match ratings).
   */
  squadSource: "api-football" | "transfermarkt";
}

export const LEAGUES: LeagueConfig[] = [
  {
    id: "liga-profesional",
    name: "Liga Profesional",
    apiFootballId: 128,
    transfermarktCompetition: "ARG1",
    seasons: [
      { season: 2026, squadSource: "transfermarkt" },
      { season: 2024, squadSource: "api-football" },
    ],
    estimatedValueBaseUsd: 1_500_000,
  },
  {
    id: "primera-nacional",
    name: "Primera Nacional",
    apiFootballId: 129,
    transfermarktCompetition: null,
    seasons: [],
    estimatedValueBaseUsd: 250_000,
  },
];

export function getLeague(id: string): LeagueConfig | undefined {
  return LEAGUES.find((l) => l.id === id);
}
