"use client";
import Link from "next/link";
import { ChevronRight, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Badge } from "@/components/Badge";
import type { DataIndex, LeagueFile } from "@/data/types";
import { useI18n } from "@/i18n/I18nProvider";
import { formatDate } from "@/lib/format";
import { loadIndex, loadLeague } from "@/lib/data";
import { deleteSavedBuild, listSavedBuilds, type SavedBuild } from "@/lib/savedBuilds";

export default function Home() {
  const { t } = useI18n();
  const [index, setIndex] = useState<DataIndex | null>(null);
  const [leagueId, setLeagueId] = useState("");
  const [season, setSeason] = useState(0);
  const [league, setLeague] = useState<LeagueFile | null>(null);
  const [saved, setSaved] = useState<SavedBuild[]>([]);

  useEffect(() => {
    setSaved(listSavedBuilds());
    loadIndex().then((idx) => {
      setIndex(idx);
      const first = idx.leagues[0];
      if (first) {
        setLeagueId(first.id);
        setSeason(first.seasons[0].season);
      }
    });
  }, []);

  useEffect(() => {
    if (leagueId && season) loadLeague(leagueId, season).then(setLeague);
  }, [leagueId, season]);

  const seasons = index?.leagues.find((l) => l.id === leagueId)?.seasons ?? [];

  return (
    <div className="home">
      <section className="hero">
        <h1>
          Puro <i>humo</i>
        </h1>
        <p>{t("tagline")}</p>
      </section>

      {saved.length > 0 && (
        <section className="home-section">
          <div className="home-section-head">
            <h2 className="section-title">{t("myBuilds")}</h2>
          </div>
          <ul className="saved-list">
            {saved.map((s) => (
              <li key={s.id}>
                <Badge clubId={s.build.clubId} clubName={s.clubName} size={30} />
                <Link href={`/build?saved=${s.id}`}>
                  <strong>{s.name}</strong> <span className="muted">· {s.clubName}</span>
                </Link>
                <span className="muted xsmall num">{formatDate(s.savedAt)}</span>
                <button
                  className="icon-btn"
                  aria-label={`${t("delete")} ${s.name}`}
                  onClick={() => {
                    deleteSavedBuild(s.id);
                    setSaved(listSavedBuilds());
                  }}
                >
                  <Trash2 size={16} strokeWidth={1.75} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="home-section">
        <div className="home-section-head">
          <h2 className="section-title">{t("pickClub")}</h2>
          <div className="picker">
            <label>
              {t("league")}
              <select value={leagueId} onChange={(e) => setLeagueId(e.target.value)}>
                {index?.leagues.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t("season")}
              <select value={season} onChange={(e) => setSeason(Number(e.target.value))}>
                {seasons.map((s) => (
                  <option key={s.season} value={s.season}>
                    {s.season}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
        {league ? (
          <>
            <p className="data-note">
              {t("dataAsOf", { date: formatDate(league.asOf) })}
              {league.source === "transfermarkt" && <> · {t("interimSource")}</>}
            </p>
            <ul className="club-list">
              {league.clubs.map((c) => (
                <li key={c.id}>
                  <Link href={`/build?league=${league.leagueId}&season=${league.season}&club=${c.id}`}>
                    <Badge clubId={c.id} clubName={c.name} size={30} />
                    <span>{c.name}</span>
                    <ChevronRight className="chev" size={18} strokeWidth={1.75} />
                  </Link>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <div aria-busy="true" aria-label={t("loading")}>
            {Array.from({ length: 6 }, (_, i) => (
              <div className="skeleton" key={i} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
