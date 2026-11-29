import { ageOn, type Player } from "./player";

/**
 * Estimated value: a transparent heuristic for Players with no Market value.
 * value = league base × age factor × form factor × minutes factor, rounded to USD 25k.
 * Always labelled as an estimate in the UI.
 */
export interface EstimatedValueInput {
  age: number | null;
  form: number | null;
  /** Minutes over the recent-match window (up to 10 matches = 900). */
  recentMinutes: number;
  leagueBaseUsd: number;
}

export function ageFactor(age: number | null): number {
  if (age === null) return 0.8;
  if (age <= 18) return 0.9;
  if (age <= 21) return 1.2;
  if (age <= 24) return 1.3;
  if (age <= 27) return 1.2;
  if (age <= 30) return 0.9;
  if (age <= 33) return 0.5;
  return 0.25;
}

export function formFactor(form: number | null): number {
  if (form === null) return 1;
  // 65% (a plain 6.5 rating) is neutral; each point moves the value 5%.
  return Math.min(2, Math.max(0.4, 1 + (form - 65) * 0.05));
}

export function minutesFactor(recentMinutes: number): number {
  const share = Math.min(1, Math.max(0, recentMinutes / 900));
  return 0.4 + 0.8 * share;
}

export function estimateValue(input: EstimatedValueInput): number {
  const raw =
    input.leagueBaseUsd * ageFactor(input.age) * formFactor(input.form) * minutesFactor(input.recentMinutes);
  return Math.max(25_000, Math.round(raw / 25_000) * 25_000);
}

export function estimatePlayerValue(player: Player, leagueBaseUsd: number, on: Date): number {
  return estimateValue({
    age: ageOn(player.birthDate, on),
    form: player.form,
    recentMinutes: player.recentMinutes,
    leagueBaseUsd,
  });
}
