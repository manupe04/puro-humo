# Puro Humo — Design

**World: the stand at night.** Floodlights, flare smoke ("humo") drifting over the terraces, the pitch as the only green in view. The builder is a tool (impeccable's *Operate* mode): precision and restraint first, with the world carried by colour, type and a scoreboard.

## Colour (dark only — fans use it at night, and the share images are dark)

| Token | Value | Use |
|---|---|---|
| `--ink` | `#13110e` | page background (warm charcoal, never pure black) |
| `--surface` / `--surface-2` | `#1c1915` / `#26221c` | panels, raised rows |
| `--line` | `#3a342b` | hairlines |
| `--chalk` | `#f3eee4` | primary text |
| `--smoke` | `#a89f8f` | secondary text (≥4.5:1 on ink) |
| `--flare` | `#ff6a2b` | the one accent: primary action, selection, focus |
| `--pos` / `--neg` / `--warn` | `#4fd18b` / `#ff4d6d` / `#f5c04a` | money and rule states only |
| `--pitch` / `--pitch-2` | `#1d5c37` / `#19512f` | the pitch, nowhere else |

## Type

- **Barlow Condensed 600/700** — display voice: club name, scoreboard figures, section titles, the share images. Uppercase only for the scoreboard and section titles.
- **Barlow 400/500/600** — everything else. Body 16px, UI 14–15px, fixed rem scale (ratio ≈1.2).
- Money and percentages use tabular figures.

## Components

- **Scoreboard**: one sticky band with Balance, Squad value, Team form and Squad rules, separated by hairlines. No stat cards.
- **Squad table**: dense rows; one "Operar" control per row expands an inline panel (no row of three buttons, no modals).
- **Pitch**: striped green, chalk lines, white shirts with position code; selection ring in flare.
- Icons: lucide, 1.75 stroke. No emoji or unicode glyphs as icons.
- Motion: 150–200 ms ease-out on state changes only.
- Badges stay generic (initials on two-colour shapes), never crests.

## Bans (from impeccable's craft floor)

Eyebrow labels above headings, gradient text, nested cards, side-stripe borders, glass, glyph icons.
