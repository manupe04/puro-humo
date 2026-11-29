"use client";
import { ChevronDown, Undo2, X } from "lucide-react";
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
  showForm: boolean;
  onAddMove: (m: Move) => void;
  onUpdateMove: (m: Move) => void;
  onRemoveMove: (id: string) => void;
  onToggleNaturalised: (id: string) => void;
  onSalary: (id: string, usd: number | null) => void;
}

function PlayerValue({ player, valueOf }: { player: Player; valueOf: (p: Player) => number }) {
  const { t, locale } = useI18n();
  if (player.marketValue) {
    const foreignLeague = player.leagueName && player.leagueName !== "Liga Profesional";
    return (
      <span title={`${t("marketValue")} · ${t("valueAsOf", { date: formatDate(player.marketValue.asOf) })}`}>
        {formatUsd(player.marketValue.usd, locale)}
        {foreignLeague && <small>{t("valueAsOf", { date: formatDate(player.marketValue.asOf) })}</small>}
      </span>
    );
  }
  return (
    <span title={t("estimatedValue")}>
      ~{formatUsd(valueOf(player), locale)}
      <small>{t("priceOrigin_estimated")}</small>
    </span>
  );
}

const OUTGOING: OutgoingMoveType[] = ["sale", "loanOut", "release"];

function PlayerRow({ player, move, props }: { player: Player; move?: Move; props: SquadPanelProps }) {
  const { t, locale } = useI18n();
  const [open, setOpen] = useState(false);
  const age = ageOn(player.birthDate, props.asOf);
  const naturalised = props.build.naturalised.includes(player.id);
  const foreign = takesForeignSlot(player, props.homeCountry, new Set());
  const departed = !!move && !isIncoming(move);
  const salary = props.build.salaries[player.id];
  const panelId = `panel-${player.id}`;

  const depart = (type: OutgoingMoveType) => {
    const base = { id: randomId(), playerId: player.id };
    if (type === "sale") props.onAddMove({ ...base, type, price: props.defaultPrice(player) });
    else if (type === "loanOut") props.onAddMove({ ...base, type, durationMonths: 12 });
    else props.onAddMove({ ...base, type });
  };

  const meta = [
    age !== null ? t("yearsOld", { n: age }) : null,
    move && isIncoming(move) && player.clubName ? player.clubName : null,
  ].filter(Boolean);

  return (
    <li className={`player-row ${departed ? "departed" : ""} ${move ? "has-move" : ""}`}>
      <div className="player-main">
        <span className={`pos-tag pos-${player.position}`}>{t(`pos_${player.position}` as MessageKey)}</span>
        <div className="grow">
          <div className="pl-name">
            {player.name}
            {player.custom && <span className="tag">{t("customPlayer")}</span>}
          </div>
          <div className="pl-meta">
            {meta.map((m) => (
              <span key={m}>{m}</span>
            ))}
            <span title={player.citizenships.join(", ")}>{player.citizenships[0] ?? "—"}</span>
            {foreign && (
              <label className={`ext-toggle ${naturalised ? "on" : ""}`} title={t("foreignSlot")}>
                <input
                  type="checkbox"
                  checked={naturalised}
                  disabled={props.readOnly}
                  onChange={() => props.onToggleNaturalised(player.id)}
                />
                {naturalised ? t("naturalised") : "EXT"}
              </label>
            )}
            {props.showForm && (
              <span className="num">
                {t("form")}: {player.form === null ? t("notEnoughData") : formatPct(player.form, locale)}
              </span>
            )}
          </div>
        </div>
        <div className="pl-value">
          <PlayerValue player={player} valueOf={props.valueOf} />
        </div>
        {!props.readOnly && (
          <div className="op-cell">
            <button
              className={`op-btn ${move ? "active" : ""}`}
              aria-expanded={open}
              aria-controls={panelId}
              onClick={() => setOpen(!open)}
            >
              {move ? t(`move_${move.type}` as MessageKey) : t("operate")}
              <ChevronDown size={14} strokeWidth={2} />
            </button>
          </div>
        )}
      </div>
      {move && (props.readOnly || !open) && <div className="move-summary"><MoveSummary move={move} /></div>}
      {open && !props.readOnly && (
        <div className="player-panel" id={panelId}>
          {!move && (
            <div className="move-types" role="group" aria-label={t("moveType")}>
              {OUTGOING.map((type) => (
                <button key={type} onClick={() => depart(type)}>
                  {t(`move_${type}` as MessageKey)}
                </button>
              ))}
            </div>
          )}
          {move && <MoveEditor move={move} defaultPrice={props.defaultPrice(player)} onChange={props.onUpdateMove} />}
          <div className="row wrap" style={{ alignItems: "flex-end" }}>
            {!departed && (
              <label className="field">
                <span>{t("salary")} (US$)</span>
                <input
                  type="number"
                  min={0}
                  step={10000}
                  inputMode="numeric"
                  value={salary ?? ""}
                  onChange={(e) => props.onSalary(player.id, e.target.value ? Number(e.target.value) : null)}
                />
              </label>
            )}
            {move && (
              <button className="btn-quiet btn-danger" onClick={() => props.onRemoveMove(move.id)}>
                {isIncoming(move) ? <X size={15} /> : <Undo2 size={15} />}
                {isIncoming(move) ? t("remove") : t("undoMove")}
              </button>
            )}
          </div>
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
  const sorted = [...props.realSquad].sort(
    (a, b) => order[a.position] - order[b.position] || b.recentMinutes - a.recentMinutes,
  );
  return (
    <section>
      {signings.length > 0 && (
        <>
          <h2 className="squad-head section-title">
            {t("signings")} <span className="count">{signings.length}</span>
          </h2>
          <ul className="player-list">
            {signings.map((m) => (
              <PlayerRow key={m.id} player={m.player} move={m} props={props} />
            ))}
          </ul>
        </>
      )}
      <h2 className="squad-head section-title">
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
