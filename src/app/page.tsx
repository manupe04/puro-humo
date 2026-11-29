"use client";
import Link from "next/link";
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
  const [leagueId, setLeagueId] = useState<string>("");
  const [season, setSeason] = useState<number>(0);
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
    <div className="page">
      <section className="hero">
        <h1>{t("appName")}</h1>
        <p>{t("tagline")}</p>
      </section>

      {saved.length > 0 && (
        <section className="card">
          <h2>{t("myBuilds")}</h2>
          <ul className="saved-list">
            {saved.map((s) => (
              <li key={s.id}>
                <Badge clubId={s.build.clubId} clubName={s.clubName} size={28} />
                <Link href={`/build?saved=${s.id}`}>
                  <strong>{s.name}</strong> · {s.clubName}
                </Link>
                <span className="muted">{formatDate(s.savedAt)}</span>
                <button
                  className="link danger"
                  onClick={() => {
                    deleteSavedBuild(s.id);
                    setSaved(listSavedBuilds());
                  }}
                >
                  {t("delete")}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card">
        <div className="row spread wrap">
          <h2>{t("pickClub")}</h2>
          <div className="row gap">
            <label>
              {t("league")}{" "}
              <select value={leagueId} onChange={(e) => setLeagueId(e.target.value)}>
                {index?.leagues.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t("season")}{" "}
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
        {league && (
          <>
            <p className="muted small">
              {t("dataAsOf", { date: formatDate(league.asOf) })}
              {league.source === "transfermarkt" && <> · {t("interimSource")}</>}
            </p>
            <ul className="club-grid">
              {league.clubs.map((c) => (
                <li key={c.id}>
                  <Link href={`/build?league=${league.leagueId}&season=${league.season}&club=${c.id}`}>
                    <Badge clubId={c.id} clubName={c.name} />
                    <span>{c.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
        {!league && <p className="muted">{t("loading")}</p>}
      </section>
    </div>
  );
}
