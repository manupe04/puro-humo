# Puro Humo

- Read `docs/PRODUCT.md` for the MVP spec and `GLOSSARY.md` for the domain language. Use glossary terms for type, function and file names, and the _UI (es)_ labels for Spanish copy.
- Record hard-to-reverse decisions as ADRs in `docs/adr/`.
- Write everything in English (code, comments, docs, commits) even when the owner writes in Spanish. The UI is bilingual: es-AR (default) and en.
- Never commit API keys. The session proxy injects the API-Football key; send a placeholder `x-apisports-key` header.
- API-Football's free plan allows 100 requests per day and covers seasons 2022–2024 only. Cache responses on disk and never re-fetch what is cached.
