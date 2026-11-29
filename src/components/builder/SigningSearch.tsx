"use client";
import { Plus, Search, UserPlus, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { IncomingMoveType, Move, MovePrice } from "@/domain/move";
import { POSITIONS, type Player, type Position } from "@/domain/player";
import { marketRowToPlayer, type MarketRow } from "@/data/types";
import type { MessageKey } from "@/i18n/messages";
import { useI18n } from "@/i18n/I18nProvider";
import { loadMarket } from "@/lib/data";
import { formatUsd } from "@/lib/format";
import { randomId } from "@/lib/builder";

function fold(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

export function SigningSearch({
  excludeIds,
  defaultPrice,
  onAdd,
}: {
  excludeIds: Set<string>;
  defaultPrice: (p: Player) => MovePrice;
  onAdd: (m: Move) => void;
}) {
  const { t, locale } = useI18n();
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<MarketRow[] | null>(null);
  const [q, setQ] = useState("");
  const [type, setType] = useState<IncomingMoveType>("purchase");
  const [custom, setCustom] = useState(false);

  useEffect(() => {
    if (open && !rows) loadMarket().then((m) => setRows(m.players));
  }, [open, rows]);

  const results = useMemo(() => {
    if (!rows || q.trim().length < 2) return [];
    const needle = fold(q.trim());
    const out: MarketRow[] = [];
    for (const r of rows) {
      if (excludeIds.has(r[0])) continue;
      if (fold(r[1]).includes(needle) || fold(r[7]).includes(needle)) out.push(r);
      if (out.length >= 30) break;
    }
    return out;
  }, [rows, q, excludeIds]);

  function add(player: Player) {
    const base = { id: randomId(), playerId: player.id, player };
    if (type === "purchase" || type === "releaseClausePurchase") onAdd({ ...base, type, price: defaultPrice(player) });
    else onAdd({ ...base, type });
    setQ("");
  }

  if (!open) {
    return (
      <div className="signing-bar">
        <button className="btn-primary" onClick={() => setOpen(true)}>
          <Plus size={16} strokeWidth={2.25} /> {t("addSigning")}
        </button>
      </div>
    );
  }

  return (
    <div className="signing-search">
      <div className="signing-bar">
        <select aria-label={t("moveType")} value={type} onChange={(e) => setType(e.target.value as IncomingMoveType)}>
          {(["purchase", "releaseClausePurchase", "freeSigning", "loanIn"] as const).map((ty) => (
            <option key={ty} value={ty}>
              {t(`move_${ty}` as MessageKey)}
            </option>
          ))}
        </select>
        <div className="search-input">
          <Search size={16} strokeWidth={1.75} />
          <input autoFocus placeholder={t("searchPlayer")} aria-label={t("searchPlayer")} value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <button className="btn-ghost" aria-pressed={custom} onClick={() => setCustom(!custom)}>
          <UserPlus size={16} strokeWidth={1.75} /> {t("createCustomPlayer")}
        </button>
        <button className="icon-btn" aria-label={t("cancel")} onClick={() => setOpen(false)}>
          <X size={18} strokeWidth={1.75} />
        </button>
      </div>
      {custom && (
        <CustomPlayerForm
          onCreate={(p) => {
            add(p);
            setCustom(false);
          }}
        />
      )}
      {!rows && <div className="skeleton" aria-label={t("loading")} />}
      {rows && !custom && q.trim().length < 2 && <p className="search-empty">{t("typeToSearch")}</p>}
      {rows && q.trim().length >= 2 && results.length === 0 && <p className="search-empty">{t("noResults")}</p>}
      <ul className="search-results">
        {results.map((r) => (
          <li key={r[0]}>
            <button onClick={() => add(marketRowToPlayer(r))}>
              <span className={`pos-tag pos-${r[2]}`}>{t(`pos_${r[2]}` as MessageKey)}</span>
              <span>
                <span className="r-name">{r[1]}</span>
                <br />
                <span className="r-club">
                  {r[7]} · {r[8]}
                </span>
              </span>
              <span className="r-value">{formatUsd(r[5], locale)}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function CustomPlayerForm({ onCreate }: { onCreate: (p: Player) => void }) {
  const { t } = useI18n();
  const [name, setName] = useState("");
  const [position, setPosition] = useState<Position>("MID");
  const [citizenship, setCitizenship] = useState("Argentina");
  const [birthDate, setBirthDate] = useState("");
  const [value, setValue] = useState("");
  return (
    <form
      className="custom-player"
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) return;
        const usd = Number(value) * 1e6;
        onCreate({
          id: `custom:${randomId()}`,
          name: name.trim(),
          position,
          citizenships: citizenship ? [citizenship.trim()] : [],
          birthDate: birthDate || undefined,
          marketValue: usd > 0 ? { usd, asOf: new Date().toISOString().slice(0, 10) } : undefined,
          form: null,
          recentMinutes: 0,
          custom: true,
        });
      }}
    >
      <input placeholder={t("name")} value={name} onChange={(e) => setName(e.target.value)} required />
      <select value={position} onChange={(e) => setPosition(e.target.value as Position)}>
        {POSITIONS.map((p) => (
          <option key={p} value={p}>
            {t(`pos_${p}` as MessageKey)}
          </option>
        ))}
      </select>
      <input placeholder={t("citizenship")} value={citizenship} onChange={(e) => setCitizenship(e.target.value)} />
      <label>
        {t("birthDate")} <input type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} />
      </label>
      <input type="number" min={0} step={0.1} placeholder={`${t("movePrice")} (M)`} value={value} onChange={(e) => setValue(e.target.value)} />
      <button className="btn-primary" type="submit">
        {t("add")}
      </button>
    </form>
  );
}
