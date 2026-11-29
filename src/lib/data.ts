import { withBase } from "./basePath";
import type { ClubFile, DataIndex, LeagueFile, MarketFile } from "@/data/types";

const cache = new Map<string, Promise<unknown>>();

function getJson<T>(url: string): Promise<T> {
  if (!cache.has(url)) {
    cache.set(
      url,
      fetch(url).then((r) => {
        if (!r.ok) throw new Error(`${r.status} ${url}`);
        return r.json();
      }),
    );
  }
  return cache.get(url) as Promise<T>;
}

export const loadIndex = () => getJson<DataIndex>(withBase("/data/index.json"));
export const loadLeague = (league: string, season: number) => getJson<LeagueFile>(withBase(`/data/${league}/${season}/league.json`));
export const loadClub = (league: string, season: number, club: string) =>
  getJson<ClubFile>(withBase(`/data/${league}/${season}/clubs/${club}.json`));
export const loadMarket = () => getJson<MarketFile>(withBase("/data/market.json"));
