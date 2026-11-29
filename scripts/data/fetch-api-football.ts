/**
 * Downloads (and caches) everything the app needs from API-Football for one league/season.
 *
 *   npx tsx scripts/data/fetch-api-football.ts --league liga-profesional --season 2024 [--teams 435,451] [--budget 80]
 *
 * Safe to re-run: cached responses are never re-fetched, so it resumes where it stopped
 * when the daily quota ran out.
 */
import { getLeague } from "../../src/config/leagues";
import {
  QuotaExhaustedError,
  cachedGet,
  cachedGetAllPages,
  getRequestsMade,
  getStatus,
  setRequestBudget,
} from "./apiFootball";
import type { AfFixtureEntry, AfTeamEntry, AfPlayerEntry } from "./apiFootballTypes";
import { lastFinishedFixtures } from "./fixtures";

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

async function main() {
  const league = getLeague(arg("league") ?? "liga-profesional");
  if (!league) throw new Error("Unknown league");
  const season = Number(arg("season") ?? 2024);
  const onlyTeams = arg("teams")?.split(",").map(Number);
  const formMatches = 10;

  const status = await getStatus();
  const left = status.limit_day - status.current;
  const budget = Math.min(Number(arg("budget") ?? left - 2), left - 2);
  console.log(`Quota: ${status.current}/${status.limit_day} used; this run may make up to ${budget} requests.`);
  setRequestBudget(Math.max(0, budget));

  const lid = league.apiFootballId;
  try {
    const teams = (await cachedGet<AfTeamEntry[]>("teams", { league: lid, season })).response;
    const fixtures = (await cachedGet<AfFixtureEntry[]>("fixtures", { league: lid, season })).response;
    const selected = teams.filter((t) => !onlyTeams || onlyTeams.includes(t.team.id));
    console.log(`${teams.length} teams, ${fixtures.length} fixtures; processing ${selected.length} teams.`);

    // Detailed fixtures (lineups + per-player ratings) for each team's last matches, 20 ids per request.
    const ids = new Set<number>();
    for (const t of selected) {
      for (const f of lastFinishedFixtures(fixtures, t.team.id, formMatches)) ids.add(f.fixture.id);
    }
    const sorted = [...ids].sort((a, b) => a - b);
    for (let i = 0; i < sorted.length; i += 20) {
      await cachedGet<AfFixtureEntry[]>("fixtures", { ids: sorted.slice(i, i + 20).join("-") });
    }
    console.log(`Detailed fixtures: ${sorted.length} cached.`);

    // Players (birth date, nationality, season stats) per team.
    for (const t of selected) {
      const players = await cachedGetAllPages<AfPlayerEntry>("players", { team: t.team.id, season });
      console.log(`  ${t.team.name}: ${players.length} players`);
    }
    console.log(`Done. Requests made this run: ${getRequestsMade()}`);
  } catch (e) {
    if (e instanceof QuotaExhaustedError) {
      console.log(`Stopped: ${e.message}. Requests made: ${getRequestsMade()}. Re-run tomorrow to resume.`);
      return;
    }
    throw e;
  }
}

main();
