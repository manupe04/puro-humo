import type { AfFixtureEntry } from "./apiFootballTypes";

const FINISHED = new Set(["FT", "AET", "PEN"]);

/** A team's last `n` finished fixtures, most recent first. */
export function lastFinishedFixtures(fixtures: AfFixtureEntry[], teamId: number, n: number): AfFixtureEntry[] {
  return fixtures
    .filter((f) => FINISHED.has(f.fixture.status.short))
    .filter((f) => f.teams.home.id === teamId || f.teams.away.id === teamId)
    .sort((a, b) => b.fixture.timestamp - a.fixture.timestamp)
    .slice(0, n);
}
