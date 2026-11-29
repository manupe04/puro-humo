"use client";
import Link from "next/link";
import { Download, GitFork, Link2, Save, Share2 } from "lucide-react";
import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { summarizeBuild, type Build } from "@/domain/build";
import { encodeBuild } from "@/domain/buildCodec";
import { estimatePlayerValue } from "@/domain/estimatedValue";
import { defaultMovePrice } from "@/domain/movePrice";
import type { Player } from "@/domain/player";
import type { ClubFile, LeagueFile } from "@/data/types";
import { useI18n } from "@/i18n/I18nProvider";
import { shareUrl } from "@/lib/basePath";
import { buildContext, buildReducer, randomId } from "@/lib/builder";
import { formatDate } from "@/lib/format";
import { saveBuild } from "@/lib/savedBuilds";
import { Badge } from "../Badge";
import { downloadShareImage } from "../share/downloadImage";
import type { ShareFormat } from "../share/ShareCard";
import { Pitch } from "./Pitch";
import { Scoreboard } from "./Scoreboard";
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
  const [toast, setToast] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [busy, setBusy] = useState<ShareFormat | null>(null);
  const shareRef = useRef<HTMLDivElement>(null);
  const ctx = useMemo(() => buildContext(club, league), [club, league]);
  const summary = useMemo(() => summarizeBuild(build, ctx), [build, ctx]);
  const asOf = useMemo(() => new Date(club.asOf), [club.asOf]);
  const estimate = (p: Player) => estimatePlayerValue(p, league.estimatedValueBaseUsd, asOf);
  const priceFor = (p: Player) => defaultMovePrice(p, estimate(p));
  const realSquad = club.players;
  const code = useMemo(() => (readOnly && shareCode ? shareCode : encodeBuild(build)), [build, readOnly, shareCode]);
  const excludeIds = useMemo(() => new Set(summary.squad.map((p) => p.id)), [summary.squad]);
  const estimatedCount = summary.squad.filter((p) => !p.marketValue).length;

  useEffect(() => {
    if (!shareOpen) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !shareRef.current?.contains(e.target as Node)) setShareOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [shareOpen]);

  function flash(text: string) {
    setToast(text);
    setTimeout(() => setToast(null), 2200);
  }

  function save() {
    const id = savedAs ?? randomId();
    const name = build.name?.trim() || `${club.club.name} ${formatDate(new Date().toISOString(), true)}`;
    saveBuild({ id, name, clubName: club.club.name, savedAt: new Date().toISOString(), build: { ...build, name } });
    if (!build.name) dispatch({ type: "patch", patch: { name } });
    setSavedAs(id);
    flash(t("saved"));
  }

  async function copyLink() {
    const url = shareUrl(code, window.location.origin);
    try {
      await navigator.clipboard.writeText(url);
      flash(t("linkCopied"));
    } catch {
      window.prompt(t("copyLink"), url);
    }
    setShareOpen(false);
  }

  async function download(format: ShareFormat) {
    setBusy(format);
    try {
      await downloadShareImage({ club, build, summary, format, locale }, `puro-humo-${club.club.id}-${format === "story" ? "9x16" : "1x1"}.png`);
    } finally {
      setBusy(null);
      setShareOpen(false);
    }
  }

  return (
    <div className="builder">
      <div className="builder-head">
        <Badge clubId={club.club.id} clubName={club.club.name} size={56} />
        <div className="grow">
          <h1>{club.club.name}</h1>
          {readOnly ? (
            <p style={{ fontSize: "1.0625rem" }}>{build.name ?? t("build")}</p>
          ) : (
            <input
              className="build-name-input"
              placeholder={t("buildName")}
              aria-label={t("buildName")}
              value={build.name ?? ""}
              onChange={(e) => dispatch({ type: "patch", patch: { name: e.target.value } })}
            />
          )}
          <p className="build-meta">
            Liga Profesional {club.season} · {t("dataAsOf", { date: formatDate(club.asOf) })}
            {club.source === "transfermarkt" && <> · {t("interimSource")}</>}
          </p>
        </div>
        {!readOnly && (
          <div className="head-actions" ref={shareRef}>
            <button className="btn-ghost" onClick={save}>
              <Save size={16} strokeWidth={1.75} /> {t("save")}
            </button>
            <button
              className="btn-primary"
              disabled={!summary.shareable}
              aria-expanded={shareOpen}
              onClick={() => setShareOpen(!shareOpen)}
            >
              <Share2 size={16} strokeWidth={2} /> {t("share")}
            </button>
            {!summary.shareable && <p className="share-blocked">{t("shareBlocked")}</p>}
            {shareOpen && (
              <div className="share-panel" role="menu">
                <button className="btn-quiet" role="menuitem" onClick={copyLink}>
                  <Link2 size={16} strokeWidth={1.75} /> {t("copyLink")}
                </button>
                <button className="btn-quiet" role="menuitem" disabled={busy !== null} onClick={() => download("story")}>
                  <Download size={16} strokeWidth={1.75} /> {busy === "story" ? t("loading") : t("downloadStory")}
                </button>
                <button className="btn-quiet" role="menuitem" disabled={busy !== null} onClick={() => download("square")}>
                  <Download size={16} strokeWidth={1.75} /> {busy === "square" ? t("loading") : t("downloadPost")}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {readOnly && (
        <div className="readonly-banner">
          <span className="muted">{t("readOnly")}</span>
          <Link className="button btn-primary" href={`/build?from=${code}`}>
            <GitFork size={16} strokeWidth={2} /> {t("buildMyOwn")}
          </Link>
        </div>
      )}

      <Scoreboard
        summary={summary}
        estimatedCount={estimatedCount}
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
        <div className="squad-col">
          {!readOnly && (
            <div style={{ marginBottom: 20 }}>
              <SigningSearch excludeIds={excludeIds} defaultPrice={priceFor} onAdd={(move) => dispatch({ type: "addMove", move, realSquad })} />
            </div>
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
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
