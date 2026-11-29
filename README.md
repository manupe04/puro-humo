# Puro Humo

Unofficial squad builder for Argentine football clubs. See `docs/PRODUCT.md`, `GLOSSARY.md` and `docs/adr/`.

## Develop

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # domain unit tests (money, rules, form, codec)
```

## Data layer

The app only reads `public/data/**` (committed). To regenerate it:

```bash
npm run data:fx      # daily EUR→USD rates (Frankfurter/ECB), cached per year
npm run data:tm      # download transfermarkt-datasets CSVs once (data/cache/transfermarkt)
npm run data:fetch -- --league liga-profesional --season 2024   # API-Football, cached + resumable
npm run data:build   # write public/data from the caches (no network)
```

- `data:fetch` checks `/status` first and spends at most the remaining daily quota (`--budget N` to cap it, `--teams 451,435` to limit clubs). Re-run it on later days to resume; cached responses are never re-fetched. The session proxy injects the API key; the script sends a placeholder.
- Player matching overrides between API-Football and Transfermarkt go in `data/player-matches.json` (`{"af:123": "tm:456"}`, or `null` to force no match).
- Squad rules per league/season: `src/config/squadRules/*.json`. Club display names: `src/config/clubs.ts`. Leagues and seasons: `src/config/leagues.ts`.

## Deploy

- **GitHub Pages** (static, see docs/adr/0004): push to `main` runs `.github/workflows/pages.yml`. One-time setup: repository Settings → Pages → Source: **GitHub Actions**. The site is served at `https://<owner>.github.io/<repo>/`.
  Local check: `STATIC_EXPORT=1 NEXT_PUBLIC_BASE_PATH=/puro-humo npx next build` and serve `out/` under `/puro-humo`.
- **Vercel** (adds per-Build Open Graph previews): default `next build`; set `NEXT_PUBLIC_SITE_URL`.
- `node scripts/site/make-og.mjs` regenerates the site-wide preview image `public/og.png`.
