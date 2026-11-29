import { ImageResponse } from "next/og";
import { summarizeBuild } from "@/domain/build";
import { decodeBuild } from "@/domain/buildCodec";
import { slotPositions } from "@/domain/formation";
import { isIncoming, moneyIn, moneyOut, type Move } from "@/domain/move";
import type { Player } from "@/domain/player";
import type { ClubFile, LeagueFile } from "@/data/types";
import { translate, type Locale, type MessageKey } from "@/i18n/messages";
import { badgeFor } from "@/lib/badge";
import { buildContext } from "@/lib/builder";
import { formatPct, formatUsd } from "@/lib/format";

export const runtime = "nodejs";

const SIZES = {
  og: { width: 1200, height: 630 },
  story: { width: 1080, height: 1920 },
  square: { width: 1080, height: 1080 },
} as const;

function shortName(name: string) {
  const parts = name.split(" ");
  return parts.length > 1 ? parts.slice(1).join(" ") : name;
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const format = (url.searchParams.get("format") ?? "og") as keyof typeof SIZES;
  const locale: Locale = url.searchParams.get("lang") === "en" ? "en" : "es";
  const t = (k: MessageKey, v?: Record<string, string | number>) => translate(locale, k, v);
  const build = decodeBuild(url.searchParams.get("b") ?? "");
  const size = SIZES[format] ?? SIZES.og;
  if (!build) return new Response("Invalid build", { status: 400 });

  const base = `${url.origin}/data/${build.leagueId}/${build.season}`;
  const [club, league] = (await Promise.all([
    fetch(`${base}/clubs/${build.clubId}.json`).then((r) => r.json()),
    fetch(`${base}/league.json`).then((r) => r.json()),
  ])) as [ClubFile, LeagueFile];
  const summary = summarizeBuild(build, buildContext(club, league));
  const badge = badgeFor(club.club.id, club.club.name);
  const positions = slotPositions(build.formation);
  const tall = format === "story";
  const wide = format === "og";
  const scale = wide ? 0.9 : 1;

  const rows = (["FWD", "MID", "DEF", "GK"] as const).map((pos) =>
    positions.map((p, i) => (p === pos ? i : -1)).filter((i) => i >= 0),
  );
  const playerName = (move: Move) => {
    if (isIncoming(move)) return move.player.name;
    return club.players.find((p) => p.id === move.playerId)?.name ?? "?";
  };
  const moveAmount = (m: Move) => {
    const v = isIncoming(m) ? moneyOut(m) : moneyIn(m);
    return v ? formatUsd(v, locale) : "";
  };
  const maxMoves = tall ? 6 : wide ? 4 : 3;

  const pitch = (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-around",
        background: "linear-gradient(#1f7a3a, #17602d)",
        border: "4px solid #e8f5e9",
        borderRadius: 16,
        padding: 12,
        flexGrow: 1,
        height: "100%",
      }}
    >
      {rows.map((row, r) => (
        <div key={r} style={{ display: "flex", justifyContent: "space-around" }}>
          {row.map((slot) => {
            const p: Player | null = summary.starters[slot];
            return (
              <div key={slot} style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 120 * scale }}>
                <div
                  style={{
                    display: "flex",
                    width: 44 * scale,
                    height: 44 * scale,
                    borderRadius: 22 * scale,
                    background: badge.primary,
                    border: `3px solid ${badge.secondary}`,
                  }}
                />
                <div
                  style={{
                    display: "flex",
                    marginTop: 4,
                    padding: "2px 8px",
                    background: "rgba(0,0,0,0.55)",
                    color: "white",
                    borderRadius: 6,
                    fontSize: 20 * scale,
                    maxWidth: 150 * scale,
                    overflow: "hidden",
                  }}
                >
                  {p ? shortName(p.name) : "—"}
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );

  const stat = (label: string, value: string, sub?: string) => (
    <div style={{ display: "flex", flexDirection: "column", padding: "8px 14px", background: "#ffffff14", borderRadius: 12, flexGrow: 1, flexBasis: 0, overflow: "hidden" }}>
      <div style={{ display: "flex", fontSize: 18, color: "#a7c4b5" }}>{label}</div>
      <div style={{ display: "flex", fontSize: wide ? 26 : 32, fontWeight: 700 }}>{value}</div>
      {sub ? <div style={{ display: "flex", fontSize: 16, color: "#a7c4b5" }}>{sub}</div> : null}
    </div>
  );

  const moveList = (title: string, moves: Move[]) => (
    <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, flexBasis: 0 }}>
      <div style={{ display: "flex", fontSize: 22, fontWeight: 700, color: "#fde68a", marginBottom: 4 }}>{title}</div>
      {moves.slice(0, maxMoves).map((m) => (
        <div key={m.id} style={{ display: "flex", flexDirection: "column", padding: "3px 0" }}>
          <span style={{ display: "flex", fontSize: 19 }}>{playerName(m)}</span>
          <span style={{ display: "flex", fontSize: 16, color: "#cbd5e1" }}>
            {t(`move_${m.type}` as MessageKey)}
            {moveAmount(m) ? ` · ${moveAmount(m)}` : ""}
          </span>
        </div>
      ))}
      {moves.length > maxMoves ? <div style={{ display: "flex", fontSize: 17, color: "#94a3b8" }}>+{moves.length - maxMoves}</div> : null}
      {moves.length === 0 ? <div style={{ display: "flex", fontSize: 18, color: "#94a3b8" }}>—</div> : null}
    </div>
  );

  const valueDiff = summary.squadValueUsd - summary.realSquadValueUsd;
  const stats = (
    <div style={{ display: "flex", gap: 10 }}>
      {stat(t("balance"), formatUsd(summary.balanceUsd, locale, { signed: true }))}
      {stat(t("squadValue"), formatUsd(summary.squadValueUsd, locale), `${formatUsd(valueDiff, locale, { signed: true })}`)}
      {stat(t("teamForm"), formatPct(summary.teamForm, locale))}
    </div>
  );

  const subs = (
    <div style={{ display: "flex", flexDirection: "column", width: wide ? 200 : 240, fontSize: 18 }}>
      <div style={{ display: "flex", fontSize: 18, color: "#a7c4b5" }}>{t("headCoach")}</div>
      <div style={{ display: "flex", fontSize: 22, fontWeight: 700, marginBottom: 10 }}>{build.headCoach ?? club.headCoach ?? "—"}</div>
      <div style={{ display: "flex", fontSize: 18, color: "#a7c4b5" }}>{t("substitutes")}</div>
      {summary.substitutes.slice(0, tall ? 16 : wide ? 9 : 12).map((p) => (
        <div key={p.id} style={{ display: "flex", padding: "1px 0" }}>
          {p.name}
        </div>
      ))}
    </div>
  );

  const header = (
    <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: 64,
          height: 64,
          borderRadius: 32,
          background: badge.primary,
          border: `6px solid ${badge.secondary}`,
          color: "white",
          fontSize: 24,
          fontWeight: 700,
        }}
      >
        {badge.initials}
      </div>
      <div style={{ display: "flex", flexDirection: "column", flexGrow: 1 }}>
        <div style={{ display: "flex", fontSize: 40, fontWeight: 800 }}>{club.club.name}</div>
        <div style={{ display: "flex", fontSize: 22, color: "#a7c4b5" }}>
          {build.name ?? t("build")} · {club.season}
        </div>
      </div>
      <div style={{ display: "flex", fontSize: 28, fontWeight: 800, color: "#fde68a" }}>Puro Humo</div>
    </div>
  );

  const footer = (
    <div style={{ display: "flex", fontSize: 14, color: "#94a3b8" }}>{t("disclaimer")}</div>
  );

  const body = wide ? (
    <div style={{ display: "flex", gap: 18, flexGrow: 1 }}>
      <div style={{ display: "flex", width: 520, flexShrink: 0 }}>{pitch}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 12, flexGrow: 1, flexBasis: 0, overflow: "hidden" }}>
        {stats}
        <div style={{ display: "flex", gap: 16 }}>
          {moveList(t("signings"), summary.signings)}
          {moveList(t("departures"), summary.departures)}
        </div>
      </div>
    </div>
  ) : (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, flexGrow: 1 }}>
      {stats}
      <div style={{ display: "flex", gap: 16, height: tall ? 1100 : 520 }}>
        {pitch}
        {subs}
      </div>
      <div style={{ display: "flex", gap: 24 }}>
        {moveList(t("signings"), summary.signings)}
        {moveList(t("departures"), summary.departures)}
      </div>
    </div>
  );

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          width: "100%",
          height: "100%",
          background: "#0b1f17",
          color: "white",
          padding: tall ? 56 : 32,
          gap: 16,
          fontFamily: "sans-serif",
        }}
      >
        {header}
        {body}
        {footer}
      </div>
    ),
    {
      ...size,
      headers: url.searchParams.has("format") && format !== "og"
        ? { "Content-Disposition": `attachment; filename="puro-humo-${format}.png"` }
        : undefined,
    },
  );
}
