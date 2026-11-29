/** Streaming readers for the cached transfermarkt-datasets CSVs. */
import { createReadStream } from "node:fs";
import path from "node:path";
import { createGunzip } from "node:zlib";
import { parse } from "csv-parse";
import { EUR_TO_USD } from "../../src/config/currency";
import type { Player } from "../../src/domain/player";

const TM_DIR = path.join(process.cwd(), "data", "cache", "transfermarkt");

export async function readTm<T = Record<string, string>>(
  name: string,
  keep: (row: Record<string, string>) => boolean = () => true,
): Promise<T[]> {
  const out: T[] = [];
  const parser = createReadStream(path.join(TM_DIR, `${name}.csv.gz`))
    .pipe(createGunzip())
    .pipe(parse({ columns: true, relax_quotes: true, relax_column_count: true }));
  for await (const row of parser) if (keep(row)) out.push(row as T);
  return out;
}

export interface TmPlayer {
  player_id: string;
  name: string;
  last_season: string;
  current_club_id: string;
  country_of_birth: string;
  country_of_citizenship: string;
  date_of_birth: string;
  sub_position: string;
  position: string;
  contract_expiration_date: string;
  current_club_domestic_competition_id: string;
  current_club_name: string;
  market_value_in_eur: string;
}

export interface TmGame {
  game_id: string;
  competition_id: string;
  season: string;
  date: string;
  home_club_id: string;
  away_club_id: string;
  home_club_manager_name: string;
  away_club_manager_name: string;
  home_club_formation: string;
  away_club_formation: string;
  competition_type: string;
}

export interface TmAppearance {
  game_id: string;
  player_id: string;
  player_club_id: string;
  date: string;
  minutes_played: string;
}

export interface TmData {
  players: TmPlayer[];
  playersById: Map<string, TmPlayer>;
  latestValuation: Map<string, { date: string; eur: number }>;
  competitions: Map<string, { name: string; country: string; tier: string }>;
  asOf: string;
}

export function tmMarketValue(tm: TmData, p: TmPlayer): Player["marketValue"] {
  const eur = Number(p.market_value_in_eur);
  if (!eur) return undefined;
  const asOf = tm.latestValuation.get(p.player_id)?.date ?? tm.asOf;
  return { usd: Math.round((eur * EUR_TO_USD) / 1000) * 1000, asOf };
}

export function tmCitizenships(p: TmPlayer): string[] {
  // The CSV carries only the first citizenship. Anyone born in Argentina holds Argentine
  // citizenship by birth, so add it; other dual nationals rely on the naturalised override.
  const list = p.country_of_citizenship ? [p.country_of_citizenship] : [];
  if (p.country_of_birth === "Argentina" && !list.includes("Argentina")) list.push("Argentina");
  return list;
}

