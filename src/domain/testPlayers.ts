import type { Player } from "./player";

/** Test helper: a Player with sensible defaults. */
export function player(id: string, overrides: Partial<Player> = {}): Player {
  return {
    id,
    name: id,
    position: "MID",
    citizenships: ["Argentina"],
    form: null,
    recentMinutes: 0,
    ...overrides,
  };
}
