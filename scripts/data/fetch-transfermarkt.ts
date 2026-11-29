/**
 * Downloads the dcaribou/transfermarkt-datasets CSVs the data layer needs, once.
 * The dataset is frozen (July 2026), so files already on disk are never re-downloaded.
 *
 *   npx tsx scripts/data/fetch-transfermarkt.ts
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const BASE = "https://pub-e682421888d945d684bcae8890b0ec20.r2.dev/data";
export const TM_DIR = path.join(process.cwd(), "data", "cache", "transfermarkt");
export const TM_FILES = ["players", "clubs", "competitions", "games", "appearances", "game_lineups", "player_valuations"];

function main() {
  mkdirSync(TM_DIR, { recursive: true });
  for (const name of TM_FILES) {
    const file = path.join(TM_DIR, `${name}.csv.gz`);
    if (existsSync(file)) {
      console.log(`cached: ${name}`);
      continue;
    }
    console.log(`downloading: ${name}`);
    // curl honours the session proxy and its CA bundle.
    const bytes = execFileSync("curl", ["-sfL", `${BASE}/${name}.csv.gz`], { maxBuffer: 1 << 30 });
    writeFileSync(file, bytes);
  }
}

main();
