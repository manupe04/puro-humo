/** Leagues the app can load. Add a league or season here and run the data layer. */
export interface LeagueConfig {
  /** Our own stable id, used in URLs and file names. */
  id: string;
  name: string;
  /** API-Football league id. */
  apiFootballId: number;
  /** Transfermarkt competition code in dcaribou/transfermarkt-datasets, if covered. */
  transfermarktCompetition: string | null;
  seasons: number[];
}

export const LEAGUES: LeagueConfig[] = [
  {
    id: "liga-profesional",
    name: "Liga Profesional",
    apiFootballId: 128,
    transfermarktCompetition: "ARG1",
    seasons: [2024],
  },
  {
    id: "primera-nacional",
    name: "Primera Nacional",
    apiFootballId: 129,
    transfermarktCompetition: null,
    seasons: [],
  },
];

export function getLeague(id: string): LeagueConfig | undefined {
  return LEAGUES.find((l) => l.id === id);
}
