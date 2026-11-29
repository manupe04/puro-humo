import type { Player, Position } from "./player";

/** A Formation as numbers of defenders, midfielders and forwards (the goalkeeper is implicit). */
export interface Formation {
  def: number;
  mid: number;
  fwd: number;
  /** Original label when it has extra lines, e.g. "4-2-3-1" for 4/5/1. */
  label?: string;
}

export const PREDEFINED_FORMATIONS = ["4-4-2", "4-3-3", "4-2-3-1", "3-5-2", "5-3-2", "4-1-3-2"] as const;

/**
 * Parses "4-2-3-1"-style strings. Extra midfield lines are merged into midfielders,
 * so "4-2-3-1" becomes 4 DEF, 5 MID, 1 FWD.
 */
export function parseFormation(text: string): Formation | null {
  const parts = text.split("-").map((p) => Number(p.trim()));
  if (parts.length < 3 || parts.some((n) => !Number.isInteger(n) || n < 0)) return null;
  const def = parts[0];
  const fwd = parts[parts.length - 1];
  const mid = parts.slice(1, -1).reduce((s, n) => s + n, 0);
  const f: Formation = parts.length > 3 ? { def, mid, fwd, label: parts.join("-") } : { def, mid, fwd };
  return isValidFormation(f) ? f : null;
}

export function isValidFormation(f: Formation): boolean {
  return f.def >= 2 && f.mid >= 1 && f.fwd >= 1 && f.def + f.mid + f.fwd === 10;
}

export function formationLabel(f: Formation): string {
  return f.label ?? `${f.def}-${f.mid}-${f.fwd}`;
}

/** Position expected at each of the 11 slots, in slot order (GK, DEF…, MID…, FWD…). */
export function slotPositions(f: Formation): Position[] {
  return [
    "GK",
    ...Array<Position>(f.def).fill("DEF"),
    ...Array<Position>(f.mid).fill("MID"),
    ...Array<Position>(f.fwd).fill("FWD"),
  ];
}

/** Most frequent formation string; ties go to the most recent. Input is most recent first. */
export function mostUsedFormation(recentFormations: (string | null)[]): string | null {
  const counts = new Map<string, number>();
  for (const f of recentFormations) if (f) counts.set(f, (counts.get(f) ?? 0) + 1);
  let best: string | null = null;
  let bestCount = 0;
  for (const f of recentFormations) {
    if (!f) continue;
    const c = counts.get(f)!;
    if (c > bestCount) {
      best = f;
      bestCount = c;
    }
  }
  return best;
}

const FALLBACK_ORDER: Record<Position, Position[]> = {
  GK: ["GK"],
  DEF: ["DEF", "MID", "FWD"],
  MID: ["MID", "DEF", "FWD"],
  FWD: ["FWD", "MID", "DEF"],
};

/**
 * Proposes Starters: for each slot, the player of that position with the most recent
 * minutes; if a position runs out, the nearest position fills in. Returns 11 player ids
 * (null where the squad has nobody left).
 */
export function proposeStarters(players: Player[], f: Formation): (string | null)[] {
  const used = new Set<string>();
  const byMinutes = [...players].sort((a, b) => b.recentMinutes - a.recentMinutes);
  return slotPositions(f).map((pos) => {
    for (const p of FALLBACK_ORDER[pos]) {
      const pick = byMinutes.find((pl) => pl.position === p && !used.has(pl.id));
      if (pick) {
        used.add(pick.id);
        return pick.id;
      }
    }
    return null;
  });
}

/**
 * Re-maps an existing lineup onto a new formation, keeping current starters where
 * their position fits and filling gaps from the squad.
 */
export function reshapeLineup(
  lineup: (string | null)[],
  players: Player[],
  to: Formation,
): (string | null)[] {
  const byId = new Map(players.map((p) => [p.id, p]));
  const current = lineup.filter((id): id is string => !!id && byId.has(id)).map((id) => byId.get(id)!);
  // Current starters first (by minutes), then everyone else.
  const rest = players.filter((p) => !current.includes(p));
  const pool = [
    ...current.map((p) => ({ ...p, recentMinutes: p.recentMinutes + 1e9 })),
    ...rest,
  ];
  return proposeStarters(pool, to);
}
