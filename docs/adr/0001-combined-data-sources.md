# Combined data sources behind our own data layer

API-Football is the primary source for the current squads, head coaches, lineups and form: it is licensed and kept up to date. Transfermarkt only provides market value and contract end dates, because it is the only source that has them. Its terms forbid commercial use, though, and its public dataset has been frozen since July 2026. Curators approve rumours from automatically detected news items, because no free and legal source provides fees. The app never reads a source directly; everything goes through our own data layer. That way Transfermarkt can be swapped for a licensed source once the app is public or carries ads.

## Consequences

- Players have to be matched between API-Football and Transfermarkt. Some matches are fixed by hand in a mapping table.
