/** Form: average match rating over recent qualifying matches, scaled to 0–100. */
export const FORM_MATCHES = 10;
export const FORM_MIN_MINUTES = 30;
export const FORM_MIN_MATCHES = 3;

export interface MatchRating {
  /** ISO date or timestamp, used to keep the most recent matches. */
  date: string;
  minutes: number;
  /** Raw API-Football rating (0–10). */
  rating: number | null;
}

/** Returns Form 0–100, or null when there are fewer than FORM_MIN_MATCHES qualifying matches. */
export function computeForm(matches: MatchRating[]): number | null {
  const qualifying = matches
    .filter((m) => m.minutes >= FORM_MIN_MINUTES && m.rating !== null && m.rating > 0)
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
    .slice(0, FORM_MATCHES);
  if (qualifying.length < FORM_MIN_MATCHES) return null;
  const avg = qualifying.reduce((s, m) => s + (m.rating as number), 0) / qualifying.length;
  return Math.round(avg * 10 * 10) / 10;
}

/** Team form: average Form of the Starters who have data; null if none have. */
export function computeTeamForm(starterForms: (number | null)[]): number | null {
  const known = starterForms.filter((f): f is number => f !== null);
  if (known.length === 0) return null;
  return Math.round((known.reduce((s, f) => s + f, 0) / known.length) * 10) / 10;
}
