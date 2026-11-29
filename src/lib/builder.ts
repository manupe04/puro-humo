import { BUILD_VERSION, cleanLineup, resultingSquad, type Build, type BuildContext } from "@/domain/build";
import { estimatePlayerValue } from "@/domain/estimatedValue";
import { parseFormation, proposeStarters, reshapeLineup, type Formation } from "@/domain/formation";
import type { Move } from "@/domain/move";
import type { Player } from "@/domain/player";
import type { ClubFile, LeagueFile } from "@/data/types";
import { getSquadRules } from "@/config/squadRules";

export const DEFAULT_FORMATION: Formation = { def: 4, mid: 4, fwd: 2 };

export function clubFormation(club: ClubFile): Formation {
  return (club.formation && parseFormation(club.formation)) || DEFAULT_FORMATION;
}

export function newBuild(club: ClubFile): Build {
  const formation = clubFormation(club);
  return {
    v: BUILD_VERSION,
    leagueId: club.leagueId,
    season: club.season,
    clubId: club.club.id,
    moves: [],
    formation,
    lineup: proposeStarters(club.players, formation),
    naturalised: [],
    salaries: {},
    createdAt: new Date().toISOString(),
  };
}

export function buildContext(club: ClubFile, league: LeagueFile): BuildContext {
  const asOf = new Date(club.asOf);
  const formation = clubFormation(club);
  return {
    realSquad: club.players,
    rules: getSquadRules(club.leagueId, club.season),
    valueOf: (p: Player) => p.marketValue?.usd ?? estimatePlayerValue(p, league.estimatedValueBaseUsd, asOf),
    realLineup: proposeStarters(club.players, formation),
  };
}

export type BuildAction =
  | { type: "replace"; build: Build }
  | { type: "addMove"; move: Move; realSquad: Player[] }
  | { type: "updateMove"; id: string; patch: Partial<Move> }
  | { type: "removeMove"; id: string; realSquad: Player[] }
  | { type: "setFormation"; formation: Formation; squad: Player[]; repropose?: boolean }
  | { type: "setLineup"; lineup: (string | null)[] }
  | { type: "patch"; patch: Partial<Pick<Build, "name" | "headCoach" | "startingBudgetUsd">> }
  | { type: "toggleNaturalised"; playerId: string }
  | { type: "setSalary"; playerId: string; usd: number | null };

export function buildReducer(state: Build, action: BuildAction): Build {
  switch (action.type) {
    case "replace":
      return action.build;
    case "addMove": {
      const moves = [...state.moves, action.move];
      return { ...state, moves, lineup: cleanLineup(state.lineup, resultingSquad(action.realSquad, moves)) };
    }
    case "updateMove":
      return {
        ...state,
        moves: state.moves.map((m) => (m.id === action.id ? ({ ...m, ...action.patch } as Move) : m)),
      };
    case "removeMove": {
      const moves = state.moves.filter((m) => m.id !== action.id);
      return { ...state, moves, lineup: cleanLineup(state.lineup, resultingSquad(action.realSquad, moves)) };
    }
    case "setFormation": {
      const lineup = action.repropose
        ? proposeStarters(action.squad, action.formation)
        : reshapeLineup(state.lineup, action.squad, action.formation);
      return { ...state, formation: action.formation, lineup };
    }
    case "setLineup":
      return { ...state, lineup: action.lineup };
    case "patch":
      return { ...state, ...action.patch };
    case "toggleNaturalised": {
      const set = new Set(state.naturalised);
      if (set.has(action.playerId)) set.delete(action.playerId);
      else set.add(action.playerId);
      return { ...state, naturalised: [...set] };
    }
    case "setSalary": {
      const salaries = { ...state.salaries };
      if (action.usd && action.usd > 0) salaries[action.playerId] = action.usd;
      else delete salaries[action.playerId];
      return { ...state, salaries };
    }
  }
}

export function randomId(): string {
  return Math.random().toString(36).slice(2, 10);
}
