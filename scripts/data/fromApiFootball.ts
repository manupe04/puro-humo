/**
 * Real squads, Head coaches, Formations and Form from cached API-Football responses,
 * enriched with Transfermarkt market values. Returns null when nothing is cached yet.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { CLUBS, normalizeName, slugify } from "../../src/config/clubs";
import type { LeagueConfig } from "../../src/config/leagues";
import { computeForm, type MatchRating } from "../../src/domain/form";
import { mostUsedFormation } from "../../src/domain/formation";
import type { Player, Position } from "../../src/domain/player";
import type { ClubFile } from "../../src/data/types";
import { CACHE_DIR, readCached, type ApiResponse } from "./apiFootball";
import type { AfFixtureEntry, AfPlayerEntry, AfTeamEntry } from "./apiFootballTypes";
import { lastFinishedFixtures } from "./fixtures";
import { tmCitizenships, tmMarketValue, type TmData, type TmPlayer } from "./transfermarkt";

const AF_POSITION: Record<string, Position> = { G: "GK", D: "DEF", M: "MID", F: "FWD" };
const OVERRIDES_FILE = path.join(process.cwd(), "data", "player-matches.json");

/** Hand-maintained "af:<id>" → "tm:<id>" (or null to force no match). */
function loadOverrides(): Record<string, string | null> {
  return existsSync(OVERRIDES_FILE) ? JSON.parse(readFileSync(OVERRIDES_FILE, "utf8")) : {};
}

function detailedFixtures(): Map<number, AfFixtureEntry> {
  const dir = path.join(CACHE_DIR, "fixtures");
  const out = new Map<number, AfFixtureEntry>();
  if (!existsSync(dir)) return out;
  for (const f of readdirSync(dir).filter((f) => f.startsWith("ids="))) {
    const body = JSON.parse(readFileSync(path.join(dir, f), "utf8")) as ApiResponse<AfFixtureEntry[]>;
    for (const fx of body.response) out.set(fx.fixture.id, fx);
  }
  return out;
}

function cachedPlayers(teamId: number, season: number): AfPlayerEntry[] | null {
  const first = readCached<AfPlayerEntry[]>("players", { team: teamId, season, page: 1 });
  if (!first) return null;
  const all = [...first.response];
  for (let page = 2; page <= first.paging.total; page++) {
    const next = readCached<AfPlayerEntry[]>("players", { team: teamId, season, page });
    if (!next) return null;
    all.push(...next.response);
  }
  return all;
}

/** Matches an API-Football player to Transfermarkt by birth date plus a shared name token. */
export function matchTransfermarkt(
  name: string,
  birthDate: string | null,
  candidates: TmPlayer[],
): TmPlayer | null {
  if (!birthDate) return null;
  const tokens = new Set(normalizeName(name).split(" ").filter((t) => t.length > 2));
  const sameBirth = candidates.filter((c) => c.date_of_birth.slice(0, 10) === birthDate);
  const named = sameBirth.filter((c) => normalizeName(c.name).split(" ").some((t) => tokens.has(t)));
  return named.length === 1 ? named[0] : null;
}

function clubIdFor(team: AfTeamEntry["team"]): { id: string; name: string } {
  const n = normalizeName(team.name);
  const cfg = CLUBS.find(
    (c) => normalizeName(c.apiFootballName ?? "") === n || normalizeName(c.shortName) === n,
  );
  return cfg ? { id: cfg.slug, name: cfg.shortName } : { id: slugify(team.name), name: team.name };
}

export async function buildApiFootballSeason(
  league: LeagueConfig,
  season: number,
  tm: TmData,
): Promise<ClubFile[] | null> {
  const teams = readCached<AfTeamEntry[]>("teams", { league: league.apiFootballId, season });
  const fixtures = readCached<AfFixtureEntry[]>("fixtures", { league: league.apiFootballId, season });
  if (!teams || !fixtures) return null;
  const details = detailedFixtures();
  const overrides = loadOverrides();
  const tmArg = tm.players.filter((p) => p.current_club_domestic_competition_id === league.transfermarktCompetition || p.country_of_citizenship === "Argentina");
  const clubs: ClubFile[] = [];

  for (const { team } of teams.response) {
    const recent = lastFinishedFixtures(fixtures.response, team.id, 10)
      .map((f) => details.get(f.fixture.id))
      .filter((f): f is AfFixtureEntry => !!f);
    const afPlayers = cachedPlayers(team.id, season);
    if (recent.length === 0 || !afPlayers) continue;

    const lineups = recent.map((f) => f.lineups?.find((l) => l.team.id === team.id)).filter((l) => !!l);
    const bio = new Map(afPlayers.map((p) => [p.player.id, p.player]));
    const positions = new Map<number, Position>();
    const ratings = new Map<number, MatchRating[]>();
    const minutes = new Map<number, number>();
    for (const l of lineups) {
      for (const { player } of [...l.startXI, ...l.substitutes]) {
        if (!positions.has(player.id) && player.pos) positions.set(player.id, AF_POSITION[player.pos]);
      }
    }
    for (const f of recent) {
      const side = f.players?.find((p) => p.team.id === team.id);
      for (const p of side?.players ?? []) {
        const g = p.statistics[0]?.games;
        if (!g) continue;
        const mins = g.minutes ?? 0;
        minutes.set(p.player.id, (minutes.get(p.player.id) ?? 0) + mins);
        const list = ratings.get(p.player.id) ?? [];
        list.push({ date: f.fixture.date, minutes: mins, rating: g.rating ? Number(g.rating) : null });
        ratings.set(p.player.id, list);
      }
    }

    const players: Player[] = [...positions.entries()].map(([id, position]) => {
      const b = bio.get(id);
      const override = overrides[`af:${id}`];
      const tmp =
        override === null
          ? null
          : override
            ? (tm.playersById.get(override.replace(/^tm:/, "")) ?? null)
            : matchTransfermarkt(b?.name ?? "", b?.birth.date ?? null, tmArg);
      const citizenships = tmp ? tmCitizenships(tmp) : b?.nationality ? [b.nationality] : [];
      return {
        id: `af:${id}`,
        name: b?.name ?? lineups.flatMap((l) => [...l.startXI, ...l.substitutes]).find((x) => x.player.id === id)!.player.name,
        position,
        birthDate: b?.birth.date ?? undefined,
        citizenships,
        marketValue: tmp ? tmMarketValue(tm, tmp) : undefined,
        contractEnd: tmp?.contract_expiration_date ? tmp.contract_expiration_date.slice(0, 10) : undefined,
        form: computeForm(ratings.get(id) ?? []),
        recentMinutes: minutes.get(id) ?? 0,
      };
    });

    const club = clubIdFor(team);
    clubs.push({
      leagueId: league.id,
      season,
      asOf: recent[0].fixture.date.slice(0, 10),
      source: "api-football",
      club,
      headCoach: lineups[0]?.coach.name ?? null,
      formation: mostUsedFormation(lineups.map((l) => l.formation)),
      players,
    });
  }
  return clubs;
}
