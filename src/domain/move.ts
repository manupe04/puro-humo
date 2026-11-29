import type { Player } from "./player";

export const INCOMING_MOVE_TYPES = ["purchase", "releaseClausePurchase", "freeSigning", "loanIn"] as const;
export const OUTGOING_MOVE_TYPES = ["sale", "loanOut", "release"] as const;

export type IncomingMoveType = (typeof INCOMING_MOVE_TYPES)[number];
export type OutgoingMoveType = (typeof OUTGOING_MOVE_TYPES)[number];
export type MoveType = IncomingMoveType | OutgoingMoveType;

export type MovePriceOrigin = "rumour" | "marketValue" | "estimated" | "custom";

export interface MovePrice {
  usd: number;
  origin: MovePriceOrigin;
}

interface MoveBase {
  id: string;
  playerId: string;
}

/** Purchase and Release-clause purchase: the Club pays the Move price. */
export interface PurchaseMove extends MoveBase {
  type: "purchase" | "releaseClausePurchase";
  price: MovePrice;
  /** Snapshot of the incoming Player, so a shared Build renders without other data. */
  player: Player;
}

export interface FreeSigningMove extends MoveBase {
  type: "freeSigning";
  player: Player;
}

export interface LoanInMove extends MoveBase {
  type: "loanIn";
  player: Player;
  loanFeeUsd?: number;
  /** Information only; never enters the Balance. */
  purchaseOptionUsd?: number;
}

/** Sale: the Club receives price × rights share. */
export interface SaleMove extends MoveBase {
  type: "sale";
  price: MovePrice;
  /** 0–1, default 1. */
  rightsShare?: number;
  destination?: string;
}

export interface LoanOutMove extends MoveBase {
  type: "loanOut";
  loanFeeUsd?: number;
  destination?: string;
  /** Loaned to a club outside Argentina. */
  abroad?: boolean;
  durationMonths?: number;
}

export interface ReleaseMove extends MoveBase {
  type: "release";
  severanceUsd?: number;
  destination?: string;
}

export type IncomingMove = PurchaseMove | FreeSigningMove | LoanInMove;
export type OutgoingMove = SaleMove | LoanOutMove | ReleaseMove;
export type Move = IncomingMove | OutgoingMove;

export function isIncoming(move: Move): move is IncomingMove {
  return (INCOMING_MOVE_TYPES as readonly string[]).includes(move.type);
}

export function isOutgoing(move: Move): move is OutgoingMove {
  return !isIncoming(move);
}

/** Money the Club receives from a Move (USD). */
export function moneyIn(move: Move): number {
  switch (move.type) {
    case "sale":
      return move.price.usd * clampShare(move.rightsShare ?? 1);
    case "loanOut":
      return move.loanFeeUsd ?? 0;
    default:
      return 0;
  }
}

/** Money the Club pays for a Move (USD). */
export function moneyOut(move: Move): number {
  switch (move.type) {
    case "purchase":
    case "releaseClausePurchase":
      return move.price.usd;
    case "loanIn":
      return move.loanFeeUsd ?? 0;
    case "release":
      return move.severanceUsd ?? 0;
    default:
      return 0;
  }
}

function clampShare(share: number): number {
  return Math.min(1, Math.max(0, share));
}
