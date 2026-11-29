# The whole Build travels in the share link

There are no accounts and no database, so a shared Build must be self-contained. The share link `/b/?c=<code>` (see ADR 0004) carries the Build as JSON, compressed with raw DEFLATE (fflate) and encoded as base64url. Every Move stores its price and, for incoming Moves, a snapshot of the Player, so a link still shows the same prices after the weekly data refresh. Real-squad players are referenced by id only and are looked up in the static data of the Build's league and season.

## Consequences

- Links are long (typically 0.5–2 KB). That is fine for WhatsApp, X, Facebook and Telegram, but rules out very large Builds.
- The `Build.v` field versions the format. Changing the shape of `Build` or `Move` needs a new version and a decoder for the old one, because links already shared can never be updated.
- The static data for every league/season that has shared Builds must stay published, and player ids must stay stable (`af:<id>`, `tm:<id>`).
