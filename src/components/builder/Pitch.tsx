"use client";
import { useState } from "react";
import type { Build } from "@/domain/build";
import { PREDEFINED_FORMATIONS, formationLabel, isValidFormation, parseFormation, slotPositions, type Formation } from "@/domain/formation";
import type { Player } from "@/domain/player";
import type { MessageKey } from "@/i18n/messages";
import { useI18n } from "@/i18n/I18nProvider";
import { formatPct } from "@/lib/format";

type Selection = { kind: "slot"; index: number } | { kind: "sub"; playerId: string } | null;

export function shortName(name: string): string {
  const parts = name.split(" ");
  return parts.length > 1 ? parts.slice(1).join(" ") : name;
}

export function Pitch({
  build,
  starters,
  substitutes,
  realHeadCoach,
  readOnly,
  onLineup,
  onFormation,
  onRepropose,
  onHeadCoach,
}: {
  build: Build;
  starters: (Player | null)[];
  substitutes: Player[];
  realHeadCoach: string | null;
  readOnly?: boolean;
  onLineup?: (lineup: (string | null)[]) => void;
  onFormation?: (f: Formation) => void;
  onRepropose?: () => void;
  onHeadCoach?: (name: string | undefined) => void;
}) {
  const { t, locale } = useI18n();
  const [selected, setSelected] = useState<Selection>(null);
  const positions = slotPositions(build.formation);
  const label = formationLabel(build.formation);
  const isPredefined = PREDEFINED_FORMATIONS.some((f) => formationLabel(parseFormation(f)!) === label);

  function apply(from: Selection, to: Selection) {
    if (!from || !to || readOnly || !onLineup) return;
    const lineup = [...build.lineup];
    if (from.kind === "slot" && to.kind === "slot") {
      [lineup[from.index], lineup[to.index]] = [lineup[to.index], lineup[from.index]];
    } else if (from.kind === "sub" && to.kind === "slot") {
      lineup[to.index] = from.playerId;
    } else if (from.kind === "slot" && to.kind === "sub") {
      lineup[from.index] = to.playerId;
    } else return;
    onLineup(lineup);
  }

  function click(target: Selection) {
    if (readOnly) return;
    if (!selected) return setSelected(target);
    if (JSON.stringify(selected) === JSON.stringify(target)) return setSelected(null);
    if (selected.kind === "sub" && target?.kind === "sub") return setSelected(target);
    apply(selected, target);
    setSelected(null);
  }

  const dragProps = (sel: Selection) =>
    readOnly
      ? {}
      : {
          draggable: true,
          onDragStart: (e: React.DragEvent) => e.dataTransfer.setData("text/plain", JSON.stringify(sel)),
          onDragOver: (e: React.DragEvent) => e.preventDefault(),
          onDrop: (e: React.DragEvent) => {
            e.preventDefault();
            try {
              apply(JSON.parse(e.dataTransfer.getData("text/plain")), sel);
            } catch {}
          },
        };

  // Rows top to bottom: forwards, midfielders, defenders, goalkeeper.
  const rows: number[][] = [];
  const idx = (pos: string) => positions.map((p, i) => (p === pos ? i : -1)).filter((i) => i >= 0);
  rows.push(idx("FWD"), idx("MID"), idx("DEF"), idx("GK"));

  return (
    <section className="pitch-wrap">
      {!readOnly && (
        <div className="pitch-controls">
          <label>
            {t("formation")}{" "}
            <select
              value={isPredefined ? PREDEFINED_FORMATIONS.find((f) => formationLabel(parseFormation(f)!) === label) : "custom"}
              onChange={(e) => {
                if (e.target.value !== "custom") onFormation?.(parseFormation(e.target.value)!);
              }}
            >
              {PREDEFINED_FORMATIONS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
              <option value="custom">{t("customFormation")} ({label})</option>
            </select>
          </label>
          <CustomFormation formation={build.formation} onChange={(f) => onFormation?.(f)} />
          <button className="secondary" onClick={onRepropose}>
            {t("resetLineup")}
          </button>
        </div>
      )}
      <div className="pitch-and-bench">
        <div className="pitch" aria-label={t("starters")}>
          <div className="pitch-formation">{label}</div>
          {rows.map((row, r) => (
            <div className="pitch-row" key={r}>
              {row.map((slot) => {
                const p = starters[slot];
                const sel = selected?.kind === "slot" && selected.index === slot;
                return (
                  <button
                    key={slot}
                    className={`pitch-player ${sel ? "selected" : ""} ${p ? "" : "empty"}`}
                    onClick={() => click({ kind: "slot", index: slot })}
                    {...dragProps({ kind: "slot", index: slot })}
                    title={p?.name}
                  >
                    <span className="shirt">{t(`pos_${positions[slot]}` as MessageKey)}</span>
                    <span className="pname">{p ? shortName(p.name) : t("emptySlot")}</span>
                    {p && p.form !== null && <span className="pform">{formatPct(p.form, locale)}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        <aside className="bench">
          <div className="coach">
            <span className="muted small">{t("headCoach")}</span>
            {readOnly ? (
              <strong>{build.headCoach ?? realHeadCoach ?? "—"}</strong>
            ) : (
              <input
                value={build.headCoach ?? realHeadCoach ?? ""}
                onChange={(e) => onHeadCoach?.(e.target.value === realHeadCoach ? undefined : e.target.value)}
                aria-label={t("changeHeadCoach")}
              />
            )}
          </div>
          <h3>{t("substitutes")}</h3>
          <ul>
            {substitutes.map((p) => {
              const sel = selected?.kind === "sub" && selected.playerId === p.id;
              return (
                <li key={p.id}>
                  <button
                    className={`bench-player ${sel ? "selected" : ""}`}
                    onClick={() => click({ kind: "sub", playerId: p.id })}
                    {...dragProps({ kind: "sub", playerId: p.id })}
                  >
                    <span className="pos-tag">{t(`pos_${p.position}` as MessageKey)}</span> {p.name}
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>
      </div>
      {!readOnly && <p className="muted small">{t("tapToSwap")}</p>}
    </section>
  );
}

function CustomFormation({ formation, onChange }: { formation: Formation; onChange: (f: Formation) => void }) {
  const { t } = useI18n();
  const [draft, setDraft] = useState(formation);
  const field = (key: keyof Formation, label: string) => (
    <label>
      {label}{" "}
      <input
        type="number"
        min={1}
        max={6}
        className="tiny"
        value={draft[key]}
        onChange={(e) => {
          const next = { def: draft.def, mid: draft.mid, fwd: draft.fwd, [key]: Number(e.target.value) };
          setDraft(next);
          if (isValidFormation(next)) onChange(next);
        }}
      />
    </label>
  );
  return (
    <details className="custom-formation">
      <summary>{t("customFormation")}</summary>
      {field("def", t("defenders"))}
      {field("mid", t("midfielders"))}
      {field("fwd", t("forwards"))}
      {!isValidFormation(draft) && <span className="neg small"> = {draft.def + draft.mid + draft.fwd}/10</span>}
    </details>
  );
}
