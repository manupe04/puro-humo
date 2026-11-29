"use client";
import { useState } from "react";
import type { Build } from "@/domain/build";
import { isIncoming, type Move, type MovePrice, type OutgoingMoveType } from "@/domain/move";
import { ageOn, type Player } from "@/domain/player";
import { takesForeignSlot } from "@/domain/squadRules";
import type { MessageKey } from "@/i18n/messages";
import { useI18n } from "@/i18n/I18nProvider";
import { formatDate, formatPct, formatUsd } from "@/lib/format";
import { randomId } from "@/lib/builder";
import { MoveEditor, MoveSummary } from "./MoveEditor";

export interface SquadPanelProps {
  build: Build;
  realSquad: Player[];
  asOf: Date;
  homeCountry: string;
  valueOf: (p: Player) => number;
  defaultPrice: (p: Player) => MovePrice;
  readOnly?: boolean;
  onAddMove: (m: Move) => void;
  onUpdateMove: (m: Move) => void;
  onRemoveMove: (id: string) => void;
  onToggleNaturalised: (id: string) => void;
  onSalary: (id: string, usd: number | null) => void;
  /** False when the source has no match ratings at all (hide the Form column). */
  showForm: boolean;
}

export function PlayerValue({ player, valueOf }: { player: Player; valueOf: (p: Player) => number }) {
  const { t, locale } = useI18n();
  if (player.marketValue) {
    return (
      <span title={`${t("marketValue")} · ${t("valueAsOf", { date: formatDate(player.marketValue.asOf) })}`}>
        {formatUsd(player.marketValue.usd, locale)}
      </span>
    );
  }
  return (
    <span className="estimated" title={t("estimatedValue")}>
      ~{formatUsd(valueOf(player), locale)} <small>({t("priceOrigin_estimated")})</small>
    </span>
  );
}

function PlayerRow({
  player,
  move,
  props,
}: {
  player: Player;
  move?: Move;
  props: SquadPanelProps;
}) {
  const { t, locale } = useI18n();
  const [open, setOpen] = useState(false);
  const age = ageOn(player.birthDate, props.asOf);
  const naturalised = props.build.naturalised.includes(player.id);
  const foreign = takesForeignSlot(player, props.homeCountry, new Set());
  const departed = move && !isIncoming(move);
  const salary = props.build.salaries[player.id];

  const depart = (type: OutgoingMoveType) => {
    const id = randomId();
    const base = { id, playerId: player.id };
    if (type === "sale") props.onAddMove({ ...base, type, price: props.defaultPrice(player) });
    else if (type === "loanOut") props.onAddMove({ ...base, type, durationMonths: 12 });
    else props.onAddMove({ ...base, type });
    setOpen(true);
  };

  return (
    <li className={`player-row ${departed ? "departed" : ""}`}>
      <div className="player-main">
        <span className="pos-tag">{t(`pos_${player.position}` as MessageKey)}</span>
        <span className="pl-name">
          {player.name}
          {player.custom && <small className="tag">{t("customPlayer")}</small>}
          {player.leagueName && player.leagueName !== "Liga Profesional" && player.marketValue && (
            <small className="muted"> · {t("foreignLeagueValue", { date: formatDate(player.marketValue.asOf) })}</small>
          )}
        </span>
        <span className="pl-age">{age ?? "—"}</span>
        <span className="pl-nat" title={player.citizenships.join(", ")}>
          {player.citizenships[0] ?? "—"}
          {foreign && (
            <label className={`nat-toggle ${naturalised ? "on" : ""}`} title={t("naturalised")}>
              <input
                type="checkbox"
                checked={naturalised}
                disabled={props.readOnly}
                onChange={() => props.onToggleNaturalised(player.id)}
              />
              {naturalised ? t("naturalised") : "EXT"}
            </label>
          )}
        </span>
        <span className="pl-value">
          <PlayerValue player={player} valueOf={props.valueOf} />
        </span>
        <span className="pl-form">{!props.showForm ? null : player.form === null ? <small className="muted">{t("notEnoughData")}</small> : formatPct(player.form, locale)}</span>
        <span className="pl-actions">
          {!props.readOnly && !move && (
            <>
              <button className="chip" onClick={() => depart("sale")}>{t("move_sale")}</button>
              <button className="chip" onClick={() => depart("loanOut")}>{t("move_loanOut")}</button>
              <button className="chip" onClick={() => depart("release")}>{t("move_release")}</button>
            </>
          )}
          {move && !props.readOnly && (
            <>
              <button className="chip active" onClick={() => setOpen(!open)}>
                {t(`move_${move.type}` as MessageKey)} {open ? "▴" : "▾"}
              </button>
              <button className="link danger" onClick={() => props.onRemoveMove(move.id)}>
                {isIncoming(move) ? t("remove") : t("undoMove")}
              </button>
            </>
          )}
          {!props.readOnly && !move && (
            <button className="link" onClick={() => setOpen(!open)} aria-label={t("salary")}>
              $
            </button>
          )}
        </span>
      </div>
      {move && props.readOnly && <MoveSummary move={move} />}
      {open && !props.readOnly && (
        <div className="player-details">
          {move && (
            <MoveEditor move={move} defaultPrice={props.defaultPrice(player)} onChange={props.onUpdateMove} />
          )}
          {!departed && (
            <label className="field">
              <span>{t("salary")} (US$)</span>
              <input
                type="number"
                min={0}
                step={10000}
                value={salary ?? ""}
                onChange={(e) => props.onSalary(player.id, e.target.value ? Number(e.target.value) : null)}
              />
            </label>
          )}
        </div>
      )}
    </li>
  );
}

export function SquadPanel(props: SquadPanelProps) {
  const { t } = useI18n();
  const moveFor = new Map(props.build.moves.map((m) => [m.playerId, m]));
  const signings = props.build.moves.filter(isIncoming);
  const order = { GK: 0, DEF: 1, MID: 2, FWD: 3 };
  const sorted = [...props.realSquad].sort((a, b) => order[a.position] - order[b.position] || b.recentMinutes - a.recentMinutes);
  return (
    <section className="squad-panel">
      <h2>
        {t("signings")} <span className="count">{signings.length}</span>
      </h2>
      <ul className="player-list">
        {signings.map((m) => (
          <PlayerRow key={m.id} player={m.player} move={m} props={props} />
        ))}
      </ul>
      <h2>
        {t("realSquad")} <span className="count">{props.realSquad.length}</span>
      </h2>
      <ul className="player-list">
        {sorted.map((p) => (
          <PlayerRow key={p.id} player={p} move={moveFor.get(p.id)} props={props} />
        ))}
      </ul>
    </section>
  );
}
