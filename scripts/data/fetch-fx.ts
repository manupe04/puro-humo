/**
 * Downloads daily EUR→USD rates (ECB fixings via Frankfurter, free, no key) into
 * data/cache/fx, one file per year. Past years are never re-fetched; the current year
 * is refreshed at most once a day.
 *
 *   npx tsx scripts/data/fetch-fx.ts
 */
import { existsSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

export const FX_DIR = path.join(process.cwd(), "data", "cache", "fx");
const FIRST_YEAR = 2004; // Transfermarkt valuations in the dataset start around here.

function main() {
  mkdirSync(FX_DIR, { recursive: true });
  const thisYear = new Date().getUTCFullYear();
  for (let year = FIRST_YEAR; year <= thisYear; year++) {
    const file = path.join(FX_DIR, `EUR-USD-${year}.json`);
    const fresh = existsSync(file) && (year < thisYear || Date.now() - statSync(file).mtimeMs < 86_400_000);
    if (fresh) continue;
    const url = `https://api.frankfurter.dev/v1/${year}-01-01..${year}-12-31?base=EUR&symbols=USD`;
    console.log(`fetching ${year}`);
    const body = JSON.parse(execFileSync("curl", ["-sf", url]).toString()) as {
      rates: Record<string, { USD: number }>;
    };
    const rates = Object.fromEntries(Object.entries(body.rates).map(([d, r]) => [d, r.USD]));
    writeFileSync(file, JSON.stringify(rates));
  }
}

main();
