# Static data layer, with Transfermarkt as an interim squad source

The app reads only static JSON under `public/data`, written by `scripts/data/build-static.ts` from on-disk caches (`data/cache`, gitignored). The fetch scripts are separate, cache every response and never re-fetch, so a run that hits API-Football's 100-requests-a-day limit resumes the next day.

Each league season in `src/config/leagues.ts` names its squad source. `api-football` is the target (squads, head coaches, lineups, ratings, enriched with Transfermarkt values). `transfermarkt` is an interim source used when API-Football data is not available: Real squads come from Transfermarkt's current clubs, the Head coach and Formation from its last 10 games, and recent minutes are approximated as 90 per start (Transfermarkt has no Argentine appearance minutes). There are no match ratings, so Form is "not enough data" for everyone.

Transfermarkt values are in EUR. At build time each one is converted to USD with the ECB EUR→USD fixing of its valuation date (or the last fixing before it), fetched from Frankfurter (free, no key) and cached per year in `data/cache/fx`.

## Consequences

- Player ids depend on the source (`tm:` vs `af:`), so moving a season from one source to the other breaks its shared links (see ADR 0002). Use the interim source only for seasons that will not switch, or accept that early links break.
- Transfermarkt's CSV carries only the first citizenship; players born in Argentina are given Argentine citizenship, and other dual nationals rely on the "naturalised" override in the Build.
