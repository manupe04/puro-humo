# Puro Humo — Product spec (MVP)

Puro Humo is an unofficial web app for building hypothetical squads ("Humo" in Spanish, "Pipe dream" in English) for Argentine football clubs and sharing them. Read `GLOSSARY.md` before writing any code: its terms are the canonical names for types, functions and UI copy.

## Scope

**Leagues:** Liga Profesional (API-Football league 128) and Primera Nacional (league 129). The app must support multiple leagues through configuration.

**Core loop:**
1. Pick one **Club**.
2. Start from its **Real squad**.
3. Make **Moves** on any **Player** (see the glossary for all seven types).
4. See the totals update live.
5. Share the **Build**.

There is no winner, no match simulation and no comparison between clubs.

## Moves and money

- The default **Move price** is the **Rumour** fee, otherwise the **Market value**, otherwise the **Estimated value**. Every price can be edited, and the UI shows where it came from (rumour / market value / estimated / custom).
- **Rights share** is optional per **Sale**. The default is 100%, and the club receives the price × the share.
- Optional amounts:
  - Loan fees on **Loan in** and **Loan out**.
  - Severance on **Release**.
  - A **Purchase option**, which is information only.
- **Salary** is optional per player. The total is shown separately and never enters the **Balance**.
- **Balance** is incoming money minus outgoing money, plus an optional **Starting budget** (0 by default). Currency is USD only.
- **Destination** is optional on departures and is filled in from the **Rumour** when there is one.
- Users can buy players from other leagues that are in the Transfermarkt dataset (Brazil, MLS, Mexico, Colombia, Europe). Show a "value as of <date>" notice on those. Users can also add a **Custom player** by hand.

## Dashboard

The dashboard shows:
- **Balance**
- **Squad value**, with the difference from the **Real squad**
- **Team form**, with the difference from the **Real squad**
- Total salaries, only when salaries were entered
- **Squad rules** status

## Pitch

- The default **Formation** is the club's most-used formation over its last 10 matches. The app proposes **Starters** from minutes played and position.
- The user can:
  - pick a predefined formation (4-4-2, 4-3-3, 4-2-3-1, 3-5-2, 5-3-2, 4-1-3-2), or create a custom one by setting the numbers of defenders, midfielders and forwards;
  - drag players between positions;
  - see the **Substitutes** column;
  - change the **Head coach**, which involves no money.

## Form

- A **Player's** **Form** is the average API-Football match rating over their last 10 official matches with at least 30 minutes played, scaled to 0–100%. A player with fewer than 3 such matches shows "not enough data".
- **Team form** is the average form of the 11 **Starters**. Starters without data are left out of the average.

## Squad rules

- **Squad rules** live in a config file per league and per season.
- They are checked live while building. A **Build** that breaks a rule cannot be shared, and the app explains what is wrong (for example, "1 foreigner too many").
- **2026 Liga Profesional rules:**
  - up to 6 foreigners registered;
  - up to 5 foreigners on the matchday sheet;
  - up to 6 players loaned out abroad;
  - a foreigner loaned abroad for at least 1 year does not take a slot.
- Unverified rules (squad list size, minimum number of goalkeepers) are warnings only until someone checks the official PDF. The Primera Nacional rules still need researching.
- **Foreign slot:** a player with Argentine citizenship does not count against the cap. The default comes from the data (Transfermarkt citizenship). The user can mark a player as naturalised, and the Build shows that override.

## Sharing

- The app exports images in 9:16 (stories) and 1:1 (posts), in the language of the person sharing.
  - **Image content:** the pitch with the Starters, the Head coach, the Substitutes column, Signings and Departures with their prices, the Balance, the Squad value, the Team form and the club's generic badge.
- Every Build also gets a share link.
  - The whole Build is encoded in the URL, including a snapshot of the prices at creation time.
  - The link has an Open Graph preview image for WhatsApp, X, Facebook and Telegram.
  - It opens read-only, with a "Build my own from this one" button.
- There are no user accounts. Several Builds are saved in localStorage, each with a name the user picks.

## Data (see docs/adr/0001)

- **API-Football** (licensed) provides squads, head coaches, fixtures, lineups/formations and per-match ratings.
  - The free plan only covers seasons 2022–2024, so **develop against season 2024**. The owner will buy one month of Pro for the 2026 load.
  - The free plan allows 100 requests per day, so cache everything.
  - The key is injected by the session proxy as header `x-apisports-key`. Send any placeholder value; never commit a key.
- **Transfermarkt** provides market value, contract end and citizenship, through the dcaribou/transfermarkt-datasets dataset (frozen at July 2026; first division only).
  - Players have to be matched to API-Football players by name, club and birth date, with a hand-maintained override table.
- **Estimated value:** a formula based on age, Form, minutes and League, for players with no market value (all of Primera Nacional). It is always labelled as an estimate.
- Everything goes through our own data layer, which produces static JSON files consumed by the app. The data refreshes weekly through a scheduled job, and the UI shows "data as of dd/mm".

## Rumours (later phase)

1. A script reads Argentine news RSS feeds and sitemaps (Olé, TyC, ESPN, Infobae, Ámbito).
2. An LLM extracts player, origin, destination and fee. The provider is configurable through an OpenAI-compatible API (DeepSeek, OpenCode, etc.).
3. The script writes **Rumour suggestions** to a Google Sheet.
4. A curator approves them, and the app shows only approved **Rumours**, with their source link.

## Legal

- No player photos. Use generic badges (initials or colour shapes that do not resemble real crests) and club names as plain text.
- Show a visible disclaimer: unofficial, not affiliated with the LPF, AFA, clubs or Futbolistas Argentinos Agremiados. Credit API-Football and Transfermarkt.
- Do not use "DT" or anything resembling Clarín's Gran DT.

## Tech

- Next.js deployed on Vercel. No database for the MVP.
- UI in Spanish (rioplatense, the default) and English. Player and club names are never translated.
- Code, comments, docs, glossary and commit messages are in English.

## Out of MVP

- A competitive mode, which must be clearly different from Gran DT.
- Comparisons between clubs.
- Sell-on percentages.
- Official licences.
