"use client";
import { useEffect, useState } from "react";
import type { Build } from "@/domain/build";
import { decodeBuild } from "@/domain/buildCodec";
import type { ClubFile, LeagueFile } from "@/data/types";
import { useI18n } from "@/i18n/I18nProvider";
import { newBuild } from "@/lib/builder";
import { loadClub, loadLeague } from "@/lib/data";
import { getSavedBuild } from "@/lib/savedBuilds";
import { BuilderView } from "./BuilderView";

export type BuilderSource =
  | { kind: "new"; league: string; season: number; club: string }
  | { kind: "saved"; id: string }
  | { kind: "fork"; code: string }
  | { kind: "shared"; code: string };

interface Loaded {
  club: ClubFile;
  league: LeagueFile;
  build: Build;
}

export function BuilderLoader({ source }: { source: BuilderSource }) {
  const { t } = useI18n();
  const [state, setState] = useState<Loaded | "error" | null>(null);

  useEffect(() => {
    let initial: Build | null = null;
    let ref: { league: string; season: number; club: string };
    if (source.kind === "new") ref = source;
    else {
      initial = source.kind === "saved" ? (getSavedBuild(source.id)?.build ?? null) : decodeBuild(source.code);
      if (!initial) return setState("error");
      if (source.kind === "fork") initial = { ...initial, name: undefined, createdAt: new Date().toISOString() };
      ref = { league: initial.leagueId, season: initial.season, club: initial.clubId };
    }
    Promise.all([loadClub(ref.league, ref.season, ref.club), loadLeague(ref.league, ref.season)])
      .then(([club, league]) => setState({ club, league, build: initial ?? newBuild(club) }))
      .catch(() => setState("error"));
  }, [source]);

  if (state === "error") return <p className="page-message">{t("invalidLink")}</p>;
  if (!state) return <p className="page-message">{t("loading")}</p>;
  return (
    <BuilderView
      club={state.club}
      league={state.league}
      initialBuild={state.build}
      readOnly={source.kind === "shared"}
      savedId={source.kind === "saved" ? source.id : undefined}
      shareCode={source.kind === "shared" ? source.code : undefined}
    />
  );
}
