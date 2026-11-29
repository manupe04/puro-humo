"use client";
import { RotateCcw } from "lucide-react";
import { INCOMING_MOVE_TYPES, OUTGOING_MOVE_TYPES, type Move, type MovePrice, type MoveType } from "@/domain/move";
import type { MessageKey } from "@/i18n/messages";
import { useI18n } from "@/i18n/I18nProvider";
import { formatUsd } from "@/lib/format";

/** Converts a Move to another type in the same direction, keeping what still applies. */
export function changeMoveType(move: Move, type: MoveType, defaultPrice: MovePrice): Move {
  const base = { id: move.id, playerId: move.playerId };
  const player = "player" in move ? move.player : undefined;
  const price = "price" in move ? move.price : defaultPrice;
  const destination = "destination" in move ? move.destination : undefined;
  switch (type) {
    case "purchase":
    case "releaseClausePurchase":
      return { ...base, type, player: player!, price };
    case "freeSigning":
      return { ...base, type, player: player! };
    case "loanIn":
      return { ...base, type, player: player! };
    case "sale":
      return { ...base, type, price, destination };
    case "loanOut":
      return { ...base, type, destination };
    case "release":
      return { ...base, type, destination };
  }
}

function Money({
  label,
  value,
  onChange,
  disabled,
}: {
  label: string;
  value: number | undefined;
  onChange: (usd: number | undefined) => void;
  disabled?: boolean;
}) {
  return (
    <label className="field">
      <span>{label} (M US$)</span>
      <input
        type="number"
        min={0}
        step={0.05}
        disabled={disabled}
        value={value === undefined ? "" : +(value / 1e6).toFixed(3)}
        onChange={(e) => onChange(e.target.value === "" ? undefined : Math.round(Number(e.target.value) * 1e6))}
      />
    </label>
  );
}

export function MoveEditor({
  move,
  defaultPrice,
  readOnly,
  onChange,
}: {
  move: Move;
  defaultPrice: MovePrice;
  readOnly?: boolean;
  onChange: (m: Move) => void;
}) {
  const { t, locale } = useI18n();
  const types = (INCOMING_MOVE_TYPES as readonly MoveType[]).includes(move.type) ? INCOMING_MOVE_TYPES : OUTGOING_MOVE_TYPES;
  const set = (patch: Partial<Move>) => onChange({ ...move, ...patch } as Move);

  if (readOnly) {
    return <MoveSummary move={move} />;
  }

  return (
    <div className="move-editor">
      <label className="field">
        <span>{t("moveType")}</span>
        <select value={move.type} onChange={(e) => onChange(changeMoveType(move, e.target.value as MoveType, defaultPrice))}>
          {types.map((ty) => (
            <option key={ty} value={ty}>
              {t(`move_${ty}` as MessageKey)}
            </option>
          ))}
        </select>
      </label>
      {"price" in move && (
        <>
          <Money
            label={t("movePrice")}
            value={move.price.usd}
            onChange={(usd) => set({ price: { usd: usd ?? 0, origin: "custom" } } as Partial<Move>)}
          />
          <span className={`origin origin-${move.price.origin}`}>
            <b>{t(`priceOrigin_${move.price.origin}` as MessageKey)}</b>
            {move.price.origin === "custom" && (
              <button
                className="btn-quiet"
                onClick={() => set({ price: defaultPrice } as Partial<Move>)}
                title={t(`priceOrigin_${defaultPrice.origin}` as MessageKey)}
              >
                <RotateCcw size={13} /> {formatUsd(defaultPrice.usd, locale)}
              </button>
            )}
          </span>
        </>
      )}
      {move.type === "sale" && (
        <label className="field">
          <span>{t("rightsShare")}</span>
          <input
            type="number"
            min={0}
            max={100}
            step={5}
            value={Math.round((move.rightsShare ?? 1) * 100)}
            onChange={(e) => set({ rightsShare: Number(e.target.value) / 100 } as Partial<Move>)}
          />
        </label>
      )}
      {(move.type === "loanIn" || move.type === "loanOut") && (
        <Money label={t("loanFee")} value={move.loanFeeUsd} onChange={(v) => set({ loanFeeUsd: v } as Partial<Move>)} />
      )}
      {move.type === "loanIn" && (
        <Money
          label={t("purchaseOption")}
          value={move.purchaseOptionUsd}
          onChange={(v) => set({ purchaseOptionUsd: v } as Partial<Move>)}
        />
      )}
      {move.type === "release" && (
        <Money label={t("severance")} value={move.severanceUsd} onChange={(v) => set({ severanceUsd: v } as Partial<Move>)} />
      )}
      {(move.type === "sale" || move.type === "loanOut" || move.type === "release") && (
        <label className="field">
          <span>{t("destination")}</span>
          <input value={move.destination ?? ""} onChange={(e) => set({ destination: e.target.value || undefined } as Partial<Move>)} />
        </label>
      )}
      {move.type === "loanOut" && (
        <>
          <label className="field check">
            <input type="checkbox" checked={!!move.abroad} onChange={(e) => set({ abroad: e.target.checked } as Partial<Move>)} />
            <span>{t("abroad")}</span>
          </label>
          <label className="field">
            <span>{t("durationMonths")}</span>
            <input
              type="number"
              min={1}
              max={36}
              value={move.durationMonths ?? 12}
              onChange={(e) => set({ durationMonths: Number(e.target.value) } as Partial<Move>)}
            />
          </label>
        </>
      )}
      {move.type === "loanIn" && move.purchaseOptionUsd !== undefined && (
        <p className="field-note">{t("purchaseOptionInfo")}</p>
      )}
    </div>
  );
}

export function MoveSummary({ move }: { move: Move }) {
  const { t, locale } = useI18n();
  const bits: string[] = [t(`move_${move.type}` as MessageKey)];
  if ("price" in move) bits.push(formatUsd(move.price.usd, locale));
  if (move.type === "sale" && move.rightsShare !== undefined && move.rightsShare !== 1)
    bits.push(`${Math.round(move.rightsShare * 100)}% ${t("rightsShare").replace("% ", "")}`);
  if ((move.type === "loanIn" || move.type === "loanOut") && move.loanFeeUsd) bits.push(`${t("loanFee")}: ${formatUsd(move.loanFeeUsd, locale)}`);
  if (move.type === "loanIn" && move.purchaseOptionUsd) bits.push(`${t("purchaseOption")}: ${formatUsd(move.purchaseOptionUsd, locale)}`);
  if (move.type === "release" && move.severanceUsd) bits.push(`${t("severance")}: ${formatUsd(move.severanceUsd, locale)}`);
  if ("destination" in move && move.destination) bits.push(`${t("destination")}: ${move.destination}`);
  return <span className="move-summary">{bits.join(" · ")}</span>;
}
