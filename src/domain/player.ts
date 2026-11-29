/** A Player as the app sees it, whatever source it came from. */
export type Position = "GK" | "DEF" | "MID" | "FWD";

export const POSITIONS: Position[] = ["GK", "DEF", "MID", "FWD"];

export interface MarketValue {
  usd: number;
  /** ISO date of the source valuation. */
  asOf: string;
}

export interface Player {
  /** Source-prefixed id: "af:123", "tm:456" or "custom:<random>". */
  id: string;
  name: string;
  position: Position;
  /** Free-text detail such as "Centre-Back". */
  detailedPosition?: string;
  birthDate?: string;
  /** Countries of citizenship, most relevant first. */
  citizenships: string[];
  marketValue?: MarketValue;
  contractEnd?: string;
  /** Form 0–100, or null when there is not enough data. */
  form: number | null;
  /** Minutes in the club's recent matches; used to propose Starters. */
  recentMinutes: number;
  /** Club name the player currently belongs to (for players outside the managed Club). */
  clubName?: string;
  /** League label for players outside the managed Club, e.g. "Brasileirão". */
  leagueName?: string;
  shirtNumber?: number;
  /** True for a Custom player. */
  custom?: boolean;
}

export function ageOn(birthDate: string | undefined, on: Date): number | null {
  if (!birthDate) return null;
  const b = new Date(birthDate);
  if (Number.isNaN(b.getTime())) return null;
  let age = on.getUTCFullYear() - b.getUTCFullYear();
  const m = on.getUTCMonth() - b.getUTCMonth();
  if (m < 0 || (m === 0 && on.getUTCDate() < b.getUTCDate())) age--;
  return age;
}
