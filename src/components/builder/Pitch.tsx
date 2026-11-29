"use client";
import { Wand2 } from "lucide-react";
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

const CUSTOM = "custom";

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
  const [customOpen, setCustomOpen] = useState(false);
  const positions = slotPositions(build.formation);
  const label = formationLabel(build.formation);
  const predefined = PREDEFINED_FORMATIONS.find((f) => f === label);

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

  const idx = (pos: string) => positions.map((p, i) => (p === pos ? i : -1)).filter((i) => i >= 0);
  const rows = [idx("FWD"), idx("MID"), idx("DEF"), idx("GK")];

  return (
    <section className="pitch-col" aria-label={t("starters")}>
      <div className="pitch-controls">
        {readOnly ? (
          <strong className="section-title">{label}</strong>
        ) : (
          <>
            <select
              aria-label={t("formation")}
              value={customOpen || !predefined ? CUSTOM : predefined}
              onChange={(e) => {
                if (e.target.value === CUSTOM) return setCustomOpen(true);
                setCustomOpen(false);
                onFormation?.(parseFormation(e.target.value)!);
              }}
            >
              {PREDEFINED_FORMATIONS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
              <option value={CUSTOM}>
                {t("customFormation")}
                {!predefined ? ` (${label})` : ""}
              </option>
            </select>
            {(customOpen || !predefined) && <CustomFormation formation={build.formation} onChange={(f) => onFormation?.(f)} />}
            <button className="btn-quiet" onClick={onRepropose}>
              <Wand2 size={15} strokeWidth={1.75} /> {t("resetLineup")}
            </button>
          </>
        )}
      </div>
      <div className="pitch-and-bench">
        <div className="pitch">
          <span className="pitch-box top" aria-hidden="true" />
          <span className="pitch-box bottom" aria-hidden="true" />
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
                    aria-pressed={sel}
                    aria-label={`${t(`pos_${positions[slot]}` as MessageKey)}: ${p?.name ?? t("emptySlot")}`}
                    {...dragProps({ kind: "slot", index: slot })}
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
            <div className="bench-label">{t("headCoach")}</div>
            {readOnly ? (
              <p style={{ marginBottom: 12, fontWeight: 600 }}>{build.headCoach ?? realHeadCoach ?? "—"}</p>
            ) : (
              <input
                value={build.headCoach ?? realHeadCoach ?? ""}
                onChange={(e) => onHeadCoach?.(e.target.value === realHeadCoach ? undefined : e.target.value)}
                aria-label={t("changeHeadCoach")}
              />
            )}
          </div>
          <div className="bench-label">
            {t("substitutes")} <span className="num">({substitutes.length})</span>
          </div>
          <ul>
            {substitutes.map((p) => {
              const sel = selected?.kind === "sub" && selected.playerId === p.id;
              return (
                <li key={p.id}>
                  <button
                    className={`bench-player ${sel ? "selected" : ""}`}
                    aria-pressed={sel}
                    onClick={() => click({ kind: "sub", playerId: p.id })}
                    {...dragProps({ kind: "sub", playerId: p.id })}
                  >
                    <span className={`pos-tag pos-${p.position}`}>{t(`pos_${p.position}` as MessageKey)}</span>
                    {p.name}
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>
      </div>
      {!readOnly && <p className="pitch-hint">{t("tapToSwap")}</p>}
    </section>
  );
}

function CustomFormation({ formation, onChange }: { formation: Formation; onChange: (f: Formation) => void }) {
  const { t } = useI18n();
  const [draft, setDraft] = useState({ def: formation.def, mid: formation.mid, fwd: formation.fwd });
  const total = draft.def + draft.mid + draft.fwd;
  const field = (key: keyof typeof draft, label: string) => (
    <label className="row" style={{ gap: 4 }}>
      {label}
      <input
        type="number"
        min={1}
        max={6}
        value={draft[key]}
        onChange={(e) => {
          const next = { ...draft, [key]: Number(e.target.value) };
          setDraft(next);
          if (isValidFormation(next)) onChange(next);
        }}
      />
    </label>
  );
  return (
    <div className="custom-formation">
      {field("def", t("defenders"))}
      {field("mid", t("midfielders"))}
      {field("fwd", t("forwards"))}
      {total !== 10 && <span className="neg num">{total}/10</span>}
    </div>
  );
}
