"use client";
import Link from "next/link";
import { useMemo, useReducer, useState } from "react";
import { summarizeBuild, type Build } from "@/domain/build";
import { encodeBuild } from "@/domain/buildCodec";
import { estimatePlayerValue } from "@/domain/estimatedValue";
import { defaultMovePrice } from "@/domain/movePrice";
import type { Player } from "@/domain/player";
import type { ClubFile, LeagueFile } from "@/data/types";
import { useI18n } from "@/i18n/I18nProvider";
import { buildContext, buildReducer } from "@/lib/builder";
import { formatDate } from "@/lib/format";
import { randomId } from "@/lib/builder";
import { saveBuild } from "@/lib/savedBuilds";
import { Badge } from "../Badge";
import { Dashboard } from "./Dashboard";
import { Pitch } from "./Pitch";
import { SigningSearch } from "./SigningSearch";
import { SquadPanel } from "./SquadPanel";

export function BuilderView({
  club,
  league,
  initialBuild,
  readOnly,
  savedId,
  shareCode,
}: {
  club: ClubFile;
  league: LeagueFile;
  initialBuild: Build;
  readOnly?: boolean;
  savedId?: string;
  shareCode?: string;
}) {
  const { t, locale } = useI18n();
  const [build, dispatch] = useReducer(buildReducer, initialBuild);
  const [savedAs, setSavedAs] = useState<string | undefined>(savedId);
  const [notice, setNotice] = useState<string | null>(null);
  const ctx = useMemo(() => buildContext(club, league), [club, league]);
  const summary = useMemo(() => summarizeBuild(build, ctx), [build, ctx]);
  const asOf = useMemo(() => new Date(club.asOf), [club.asOf]);
  const estimate = (p: Player) => estimatePlayerValue(p, league.estimatedValueBaseUsd, asOf);
  const priceFor = (p: Player) => defaultMovePrice(p, estimate(p));
  const realSquad = club.players;

  const code = useMemo(() => (readOnly && shareCode ? shareCode : encodeBuild(build)), [build, readOnly, shareCode]);
  const shareUrl = typeof window !== "undefined" ? `${window.location.origin}/b/${code}` : `/b/${code}`;
  const imageUrl = (format: "story" | "square") => `/api/og?format=${format}&lang=${locale}&b=${code}`;

  function save() {
    const id = savedAs ?? randomId();
    const name = build.name?.trim() || `${club.club.name} ${formatDate(new Date().toISOString(), true)}`;
    saveBuild({ id, name, clubName: club.club.name, savedAt: new Date().toISOString(), build: { ...build, name } });
    if (!build.name) dispatch({ type: "patch", patch: { name } });
    setSavedAs(id);
    flash(t("saved"));
  }

  function flash(text: string) {
    setNotice(text);
    setTimeout(() => setNotice(null), 2000);
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      flash(t("linkCopied"));
    } catch {
      window.prompt(t("copyLink"), shareUrl);
    }
  }

  const excludeIds = useMemo(() => new Set(summary.squad.map((p) => p.id)), [summary.squad]);

  return (
    <div className="builder">
      <div className="builder-head">
        <Badge clubId={club.club.id} clubName={club.club.name} size={52} />
        <div className="grow">
          <h1>{club.club.name}</h1>
          {readOnly ? (
            <p className="build-name">{build.name ?? t("build")}</p>
          ) : (
            <input
              className="build-name-input"
              placeholder={t("buildName")}
              value={build.name ?? ""}
              onChange={(e) => dispatch({ type: "patch", patch: { name: e.target.value } })}
            />
          )}
          <p className="muted small">
            {league.leagueId === "liga-profesional" ? "Liga Profesional" : league.leagueId} {club.season} ·{" "}
            {t("dataAsOf", { date: formatDate(club.asOf) })}
            {club.source === "transfermarkt" && <> · {t("interimSource")}</>}
          </p>
        </div>
        <div className="share-bar">
          {readOnly ? (
            <Link className="button primary" href={`/build?from=${code}`}>
              {t("buildMyOwn")}
            </Link>
          ) : (
            <>
              <button className="secondary" onClick={save}>
                {t("save")}
              </button>
              <button className="primary" disabled={!summary.shareable} onClick={copyLink} title={summary.shareable ? "" : t("shareBlocked")}>
                {t("copyLink")}
              </button>
              {summary.shareable ? (
                <>
                  <a className="button secondary" href={imageUrl("story")} download="puro-humo-9x16.png">
                    {t("downloadStory")}
                  </a>
                  <a className="button secondary" href={imageUrl("square")} download="puro-humo-1x1.png">
                    {t("downloadPost")}
                  </a>
                </>
              ) : (
                <p className="neg small">{t("shareBlocked")}</p>
              )}
            </>
          )}
          {notice && <span className="notice">{notice}</span>}
        </div>
      </div>

      {readOnly && <p className="readonly-banner">{t("readOnly")}</p>}

      <Dashboard
        summary={summary}
        startingBudgetUsd={build.startingBudgetUsd}
        readOnly={readOnly}
        onBudget={(usd) => dispatch({ type: "patch", patch: { startingBudgetUsd: usd } })}
      />

      <div className="builder-grid">
        <Pitch
          build={build}
          starters={summary.starters}
          substitutes={summary.substitutes}
          realHeadCoach={club.headCoach}
          readOnly={readOnly}
          onLineup={(lineup) => dispatch({ type: "setLineup", lineup })}
          onFormation={(formation) => dispatch({ type: "setFormation", formation, squad: summary.squad })}
          onRepropose={() => dispatch({ type: "setFormation", formation: build.formation, squad: summary.squad, repropose: true })}
          onHeadCoach={(name) => dispatch({ type: "patch", patch: { headCoach: name } })}
        />
        <div>
          {!readOnly && (
            <SigningSearch
              excludeIds={excludeIds}
              defaultPrice={priceFor}
              onAdd={(move) => dispatch({ type: "addMove", move, realSquad })}
            />
          )}
          <SquadPanel
            build={build}
            realSquad={realSquad}
            asOf={asOf}
            homeCountry={ctx.rules.homeCountry}
            valueOf={ctx.valueOf}
            defaultPrice={priceFor}
            readOnly={readOnly}
            showForm={realSquad.some((p) => p.form !== null)}
            onAddMove={(move) => dispatch({ type: "addMove", move, realSquad })}
            onUpdateMove={(move) => dispatch({ type: "updateMove", id: move.id, patch: move })}
            onRemoveMove={(id) => dispatch({ type: "removeMove", id, realSquad })}
            onToggleNaturalised={(playerId) => dispatch({ type: "toggleNaturalised", playerId })}
            onSalary={(playerId, usd) => dispatch({ type: "setSalary", playerId, usd })}
          />
        </div>
      </div>
    </div>
  );
}
