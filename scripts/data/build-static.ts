/**
 * Builds the static JSON the app reads (public/data) from cached sources only.
 * It never calls a network API: run fetch-api-football / fetch-transfermarkt first.
 *
 *   npx tsx scripts/data/build-static.ts
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { CLUBS, slugify } from "../../src/config/clubs";
import { LEAGUES, type LeagueConfig } from "../../src/config/leagues";
import type { Player, Position } from "../../src/domain/player";
import { mostUsedFormation, parseFormation } from "../../src/domain/formation";
import type { ClubFile, DataIndex, LeagueFile, MarketFile, MarketRow } from "../../src/data/types";
import { loadEurUsd, readTm, tmCitizenships, tmMarketValue, type TmAppearance, type TmData, type TmGame, type TmPlayer } from "./transfermarkt";
import { buildApiFootballSeason } from "./fromApiFootball";

const OUT = path.join(process.cwd(), "public", "data");
const RECENT_MATCHES = 10;

const TM_POSITION: Record<string, Position> = {
  Goalkeeper: "GK",
  Defender: "DEF",
  Midfield: "MID",
  Attack: "FWD",
};

const COMPETITION_LABELS: Record<string, string> = {
  ARG1: "Liga Profesional",
  BRA1: "Brasileirão",
  MLS1: "MLS",
  MEX1: "Liga MX",
  GB1: "Premier League",
  ES1: "LaLiga",
  IT1: "Serie A",
  L1: "Bundesliga",
  FR1: "Ligue 1",
  PO1: "Liga Portugal",
  NL1: "Eredivisie",
  TR1: "Süper Lig",
  SA1: "Saudi Pro League",
};

function write(rel: string, data: unknown) {
  const file = path.join(OUT, rel);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(data));
}

function day(iso: string): string {
  return iso.slice(0, 10);
}

async function loadTransfermarkt(): Promise<TmData> {
  console.log("Reading Transfermarkt CSVs…");
  const players = await readTm<TmPlayer>("players");
  const latestValuation = new Map<string, { date: string; eur: number }>();
  let asOf = "";
  for (const v of await readTm("player_valuations")) {
    const prev = latestValuation.get(v.player_id);
    if (!prev || v.date > prev.date) latestValuation.set(v.player_id, { date: day(v.date), eur: Number(v.market_value_in_eur) });
    if (v.date > asOf) asOf = v.date;
  }
  const competitions = new Map(
    (await readTm("competitions")).map((c) => [
      c.competition_id,
      { name: c.name, country: c.country_name, tier: c.sub_type },
    ]),
  );
  const eurUsd = loadEurUsd();
  return {
    players,
    playersById: new Map(players.map((p) => [p.player_id, p])),
    latestValuation,
    competitions,
    asOf: day(asOf),
    eurUsd,
    eurUsdDates: Object.keys(eurUsd).sort(),
  };
}

function clubConfigForTm(tmId: string, tmName: string) {
  return CLUBS.find((c) => c.transfermarktId === tmId) ?? { slug: slugify(tmName), shortName: tmName };
}

/** Interim source: Real squads from Transfermarkt's current clubs, minutes/formations from its games. */
async function buildTransfermarktSeason(league: LeagueConfig, season: number, tm: TmData) {
  const comp = league.transfermarktCompetition;
  if (!comp) return null;
  const latestSeason = Math.max(
    ...tm.players.filter((p) => p.current_club_domestic_competition_id === comp).map((p) => Number(p.last_season)),
  );
  const clubIds = new Set(
    tm.players
      .filter((p) => p.current_club_domestic_competition_id === comp && Number(p.last_season) === latestSeason)
      .map((p) => p.current_club_id),
  );
  const tmClubs = (await readTm("clubs")).filter((c) => clubIds.has(c.club_id));

  const games = await readTm<TmGame>("games", (g) => clubIds.has(g.home_club_id) || clubIds.has(g.away_club_id));
  games.sort((a, b) => (a.date < b.date ? 1 : -1));
  const recentByClub = new Map<string, TmGame[]>();
  for (const id of clubIds) {
    recentByClub.set(id, games.filter((g) => g.home_club_id === id || g.away_club_id === id).slice(0, RECENT_MATCHES));
  }
  const recentGameIds = new Set([...recentByClub.values()].flat().map((g) => g.game_id));
  // Transfermarkt has no Argentine appearance minutes, so starts in the last matches stand in:
  // 90 minutes per start (substitute appearances are not recorded).
  const minutes = new Map<string, number>();
  const apps = await readTm<TmAppearance>("appearances", (a) => recentGameIds.has(a.game_id));
  for (const a of apps) {
    const key = `${a.player_club_id}:${a.player_id}`;
    minutes.set(key, (minutes.get(key) ?? 0) + Number(a.minutes_played || 0));
  }
  if (apps.length === 0) {
    const starts = await readTm("game_lineups", (l) => l.type === "starting_lineup" && recentGameIds.has(l.game_id));
    for (const l of starts) {
      const key = `${l.club_id}:${l.player_id}`;
      minutes.set(key, (minutes.get(key) ?? 0) + 90);
    }
  }

  const clubs: ClubFile[] = [];
  for (const c of tmClubs) {
    const cfg = clubConfigForTm(c.club_id, c.name);
    const recent = recentByClub.get(c.club_id) ?? [];
    const side = (g: TmGame) => (g.home_club_id === c.club_id ? "home" : "away");
    const formations = recent.map((g) => {
      const raw = side(g) === "home" ? g.home_club_formation : g.away_club_formation;
      const parsed = parseFormation((raw ?? "").split(" ")[0]);
      return parsed ? (raw ?? "").split(" ")[0] : null;
    });
    const latest = recent[0];
    const players: Player[] = tm.players
      .filter((p) => p.current_club_id === c.club_id && Number(p.last_season) >= latestSeason)
      .map((p) => ({
        id: `tm:${p.player_id}`,
        name: p.name,
        position: TM_POSITION[p.position] ?? "MID",
        detailedPosition: p.sub_position || undefined,
        birthDate: p.date_of_birth ? day(p.date_of_birth) : undefined,
        citizenships: tmCitizenships(p),
        marketValue: tmMarketValue(tm, p),
        contractEnd: p.contract_expiration_date ? day(p.contract_expiration_date) : undefined,
        form: null,
        recentMinutes: minutes.get(`${c.club_id}:${p.player_id}`) ?? 0,
      }));
    clubs.push({
      leagueId: league.id,
      season,
      asOf: latest ? day(latest.date) : tm.asOf,
      source: "transfermarkt",
      club: { id: cfg.slug, name: cfg.shortName },
      headCoach: latest ? (side(latest) === "home" ? latest.home_club_manager_name : latest.away_club_manager_name) || null : null,
      formation: mostUsedFormation(formations),
      players,
    });
  }
  return clubs;
}

function buildMarket(tm: TmData): MarketFile {
  const rows: MarketRow[] = [];
  for (const p of tm.players) {
    const comp = tm.competitions.get(p.current_club_domestic_competition_id);
    if (!comp || comp.tier !== "first_tier" || Number(p.last_season) < 2025) continue;
    const mv = tmMarketValue(tm, p);
    if (!mv) continue;
    const label = COMPETITION_LABELS[p.current_club_domestic_competition_id] ?? `${comp.country}`;
    const clubName =
      CLUBS.find((c) => c.transfermarktId === p.current_club_id)?.shortName ?? p.current_club_name;
    rows.push([
      `tm:${p.player_id}`,
      p.name,
      TM_POSITION[p.position] ?? "MID",
      p.date_of_birth ? day(p.date_of_birth) : "",
      tmCitizenships(p).join("|"),
      mv.usd,
      mv.asOf,
      clubName,
      label,
      p.contract_expiration_date ? day(p.contract_expiration_date) : "",
    ]);
  }
  rows.sort((a, b) => b[5] - a[5]);
  return { asOf: tm.asOf, players: rows };
}

async function main() {
  const tm = await loadTransfermarkt();
  const index: DataIndex = { generatedAt: new Date().toISOString(), leagues: [] };

  for (const league of LEAGUES) {
    const entry: DataIndex["leagues"][number] = { id: league.id, name: league.name, seasons: [] };
    for (const { season, squadSource } of league.seasons) {
      const clubs =
        squadSource === "api-football"
          ? await buildApiFootballSeason(league, season, tm)
          : await buildTransfermarktSeason(league, season, tm);
      if (!clubs || clubs.length === 0) {
        console.log(`- ${league.name} ${season}: no cached ${squadSource} data, skipped.`);
        continue;
      }
      const asOf = clubs.map((c) => c.asOf).sort().at(-1)!;
      for (const c of clubs) write(`${league.id}/${season}/clubs/${c.club.id}.json`, c);
      const leagueFile: LeagueFile = {
        leagueId: league.id,
        season,
        asOf,
        source: squadSource,
        estimatedValueBaseUsd: league.estimatedValueBaseUsd,
        clubs: clubs.map((c) => c.club).sort((a, b) => a.name.localeCompare(b.name, "es")),
      };
      write(`${league.id}/${season}/league.json`, leagueFile);
      entry.seasons.push({ season, asOf, source: squadSource, clubCount: clubs.length });
      console.log(`- ${league.name} ${season}: ${clubs.length} clubs (${squadSource}), as of ${asOf}`);
      for (const c of clubs.filter((c) => !c.formation)) console.log(`  ! ${c.club.name}: no formation data`);
    }
    if (entry.seasons.length) index.leagues.push(entry);
  }

  const market = buildMarket(tm);
  write("market.json", market);
  console.log(`- Market: ${market.players.length} players`);
  write("index.json", index);
}

main();

