import type { MovePrice } from "./move";
import type { Player } from "./player";

export interface Rumour {
  playerId: string;
  feeUsd?: number;
  originClub?: string;
  destinationClub?: string;
  sourceUrl: string;
  date: string;
}

/** Default Move price: Rumour fee, otherwise Market value, otherwise Estimated value. */
export function defaultMovePrice(
  player: Player,
  estimatedValueUsd: number,
  rumour?: Rumour,
): MovePrice {
  if (rumour?.feeUsd !== undefined) return { usd: rumour.feeUsd, origin: "rumour" };
  if (player.marketValue) return { usd: player.marketValue.usd, origin: "marketValue" };
  return { usd: estimatedValueUsd, origin: "estimated" };
}
