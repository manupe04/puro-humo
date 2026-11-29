/** Minimal shapes of the API-Football responses the data layer reads. */
export interface AfTeamEntry {
  team: { id: number; name: string; code: string | null; country: string; logo: string };
  venue: { name: string | null; city: string | null };
}

export interface AfFixtureEntry {
  fixture: { id: number; date: string; timestamp: number; status: { short: string } };
  league: { id: number; season: number; round: string };
  teams: { home: { id: number; name: string }; away: { id: number; name: string } };
  goals: { home: number | null; away: number | null };
  lineups?: AfLineup[];
  players?: { team: { id: number }; players: AfFixturePlayer[] }[];
}

export interface AfLineup {
  team: { id: number; name: string };
  coach: { id: number | null; name: string | null };
  formation: string | null;
  startXI: { player: AfLineupPlayer }[];
  substitutes: { player: AfLineupPlayer }[];
}

export interface AfLineupPlayer {
  id: number;
  name: string;
  number: number | null;
  pos: "G" | "D" | "M" | "F" | null;
  grid: string | null;
}

export interface AfFixturePlayer {
  player: { id: number; name: string };
  statistics: { games: { minutes: number | null; rating: string | null; position: string | null; substitute: boolean } }[];
}

export interface AfPlayerEntry {
  player: {
    id: number;
    name: string;
    firstname: string | null;
    lastname: string | null;
    age: number | null;
    birth: { date: string | null; place: string | null; country: string | null };
    nationality: string | null;
  };
  statistics: {
    team: { id: number };
    league: { id: number; season: number };
    games: { appearences: number | null; minutes: number | null; position: string | null; rating: string | null };
  }[];
}
