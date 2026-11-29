/**
 * The shareable image of a Build. Inline styles and flex only, so the same markup renders
 * in the browser (html-to-image downloads) and in Satori (server Open Graph image).
 */
import type { Build, BuildSummary } from "@/domain/build";
import { slotPositions } from "@/domain/formation";
import { isIncoming, moneyIn, moneyOut, type Move } from "@/domain/move";
import type { ClubFile } from "@/data/types";
import { translate, type Locale, type MessageKey } from "@/i18n/messages";
import { badgeFor } from "@/lib/badge";
import { formatPct, formatUsd } from "@/lib/format";
import { formationLabel } from "@/domain/formation";

export type ShareFormat = "og" | "story" | "square";

export const SHARE_SIZES: Record<ShareFormat, { width: number; height: number }> = {
  og: { width: 1200, height: 630 },
  story: { width: 1080, height: 1920 },
  square: { width: 1080, height: 1080 },
};

const C = {
  ink: "#13110e",
  surface: "#1c1915",
  line: "#3a342b",
  chalk: "#f3eee4",
  smoke: "#a89f8f",
  flare: "#ff6a2b",
  pos: "#4fd18b",
  neg: "#ff4d6d",
  pitch: "#1d5c37",
  pitch2: "#19512f",
};
const DISPLAY = "Barlow Condensed";
const BODY = "Barlow";

function surname(name: string) {
  const parts = name.split(" ");
  return parts.length > 1 ? parts.slice(1).join(" ") : name;
}

export function ShareCard({
  club,
  build,
  summary,
  format,
  locale,
}: {
  club: ClubFile;
  build: Build;
  summary: BuildSummary;
  format: ShareFormat;
  locale: Locale;
}) {
  const t = (k: MessageKey, v?: Record<string, string | number>) => translate(locale, k, v);
  const { width, height } = SHARE_SIZES[format];
  const tall = format === "story";
  const wide = format === "og";
  const badge = badgeFor(club.club.id, club.club.name);
  const positions = slotPositions(build.formation);
  const rows = (["FWD", "MID", "DEF", "GK"] as const).map((pos) =>
    positions.map((p, i) => (p === pos ? i : -1)).filter((i) => i >= 0),
  );
  const nameOf = (m: Move) =>
    isIncoming(m) ? m.player.name : (club.players.find((p) => p.id === m.playerId)?.name ?? "?");
  const amountOf = (m: Move) => {
    const v = isIncoming(m) ? moneyOut(m) : moneyIn(m);
    return v ? formatUsd(v, locale) : "";
  };
  const valueDiff = summary.squadValueUsd - summary.realSquadValueUsd;
  const maxMoves = tall ? 7 : wide ? 4 : 4;
  const pad = tall ? 64 : wide ? 36 : 48;
  const shirt = wide ? 40 : 52;
  const nameSize = wide ? 19 : 24;

  const pitch = (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-around",
        flexGrow: 1,
        height: "100%",
        padding: "14px 8px",
        borderRadius: 10,
        border: `3px solid rgba(243,238,228,0.7)`,
        backgroundColor: C.pitch,
        backgroundImage: `linear-gradient(${C.pitch} 50%, ${C.pitch2} 50%)`,
        backgroundSize: `100% ${tall ? 140 : wide ? 70 : 100}px`,
      }}
    >
      {rows.map((row, r) => (
        <div key={r} style={{ display: "flex", justifyContent: "space-around" }}>
          {row.map((slot) => {
            const p = summary.starters[slot];
            return (
              <div key={slot} style={{ display: "flex", flexDirection: "column", alignItems: "center", width: wide ? 110 : 150 }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: shirt,
                    height: shirt,
                    borderRadius: shirt / 2,
                    backgroundColor: C.chalk,
                    color: C.pitch2,
                    fontFamily: DISPLAY,
                    fontWeight: 700,
                    fontSize: shirt * 0.36,
                  }}
                >
                  {t(`pos_${positions[slot]}` as MessageKey)}
                </div>
                <div
                  style={{
                    display: "flex",
                    marginTop: 6,
                    padding: "2px 8px",
                    borderRadius: 4,
                    backgroundColor: "rgba(19,17,14,0.78)",
                    color: C.chalk,
                    fontFamily: BODY,
                    fontWeight: 600,
                    fontSize: nameSize,
                  }}
                >
                  {p ? surname(p.name) : "—"}
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );

  const figure = (label: string, value: string, sub?: string, tone?: string) => (
    <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, flexBasis: 0, paddingRight: 12 }}>
      <div style={{ display: "flex", fontFamily: DISPLAY, fontWeight: 600, fontSize: wide ? 17 : 21, letterSpacing: 1.5, color: C.smoke, textTransform: "uppercase" }}>
        {label}
      </div>
      <div style={{ display: "flex", fontFamily: DISPLAY, fontWeight: 700, fontSize: wide ? 40 : tall ? 60 : 52, color: tone ?? C.chalk, lineHeight: 1.05 }}>
        {value}
      </div>
      {sub ? <div style={{ display: "flex", fontFamily: BODY, fontSize: wide ? 16 : 20, color: C.smoke }}>{sub}</div> : null}
    </div>
  );

  const scoreboard = (
    <div style={{ display: "flex", padding: "14px 0", borderTop: `2px solid ${C.line}`, borderBottom: `2px solid ${C.line}` }}>
      {figure(t("balance"), formatUsd(summary.balanceUsd, locale, { signed: true }), undefined, summary.balanceUsd < 0 ? C.neg : C.pos)}
      {figure(t("squadValue"), formatUsd(summary.squadValueUsd, locale), `${formatUsd(valueDiff, locale, { signed: true })} ${t("vsReal")}`)}
      {figure(t("teamForm"), formatPct(summary.teamForm, locale))}
    </div>
  );

  const moveList = (title: string, moves: Move[]) => (
    <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, flexBasis: 0 }}>
      <div style={{ display: "flex", fontFamily: DISPLAY, fontWeight: 700, fontSize: wide ? 22 : 28, color: C.flare, textTransform: "uppercase", letterSpacing: 1, marginBottom: 6 }}>
        {title}
      </div>
      {moves.slice(0, maxMoves).map((m) => (
        <div key={m.id} style={{ display: "flex", flexDirection: "column", padding: "4px 0", borderTop: `1px solid ${C.line}` }}>
          <div style={{ display: "flex", fontFamily: BODY, fontWeight: 600, fontSize: wide ? 18 : 23, color: C.chalk }}>{nameOf(m)}</div>
          <div style={{ display: "flex", fontFamily: BODY, fontSize: wide ? 15 : 19, color: C.smoke }}>
            {t(`move_${m.type}` as MessageKey)}
            {amountOf(m) ? ` · ${amountOf(m)}` : ""}
          </div>
        </div>
      ))}
      {moves.length > maxMoves ? (
        <div style={{ display: "flex", fontFamily: BODY, fontSize: 18, color: C.smoke }}>+{moves.length - maxMoves}</div>
      ) : null}
      {moves.length === 0 ? <div style={{ display: "flex", fontFamily: BODY, fontSize: 20, color: C.smoke }}>—</div> : null}
    </div>
  );

  const bench = (
    <div style={{ display: "flex", flexDirection: "column", width: 260, flexShrink: 0 }}>
      <div style={{ display: "flex", fontFamily: DISPLAY, fontWeight: 600, fontSize: 20, letterSpacing: 1.5, color: C.smoke, textTransform: "uppercase" }}>
        {t("headCoach")}
      </div>
      <div style={{ display: "flex", fontFamily: BODY, fontWeight: 600, fontSize: 26, color: C.chalk, marginBottom: 16 }}>
        {build.headCoach ?? club.headCoach ?? "—"}
      </div>
      <div style={{ display: "flex", fontFamily: DISPLAY, fontWeight: 600, fontSize: 20, letterSpacing: 1.5, color: C.smoke, textTransform: "uppercase" }}>
        {t("substitutes")}
      </div>
      {summary.substitutes.slice(0, tall ? 18 : 11).map((p) => (
        <div key={p.id} style={{ display: "flex", fontFamily: BODY, fontSize: 21, color: C.chalk, padding: "2px 0" }}>
          {p.name}
        </div>
      ))}
      {summary.substitutes.length > (tall ? 18 : 11) ? (
        <div style={{ display: "flex", fontFamily: BODY, fontSize: 19, color: C.smoke }}>+{summary.substitutes.length - (tall ? 18 : 11)}</div>
      ) : null}
    </div>
  );

  const header = (
    <div style={{ display: "flex", alignItems: "center" }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: wide ? 64 : 84,
          height: wide ? 64 : 84,
          borderRadius: 999,
          backgroundColor: badge.primary,
          border: `${wide ? 6 : 8}px solid ${badge.secondary}`,
          color: "#fff",
          fontFamily: DISPLAY,
          fontWeight: 700,
          fontSize: wide ? 26 : 34,
          marginRight: 18,
        }}
      >
        {badge.initials}
      </div>
      <div style={{ display: "flex", flexDirection: "column", flexGrow: 1 }}>
        <div style={{ display: "flex", fontFamily: DISPLAY, fontWeight: 700, fontSize: wide ? 52 : 68, color: C.chalk, lineHeight: 1, textTransform: "uppercase" }}>
          {club.club.name}
        </div>
        <div style={{ display: "flex", fontFamily: BODY, fontSize: wide ? 20 : 26, color: C.smoke, marginTop: 4 }}>
          {build.name ?? t("build")} · {formationLabel(build.formation)}
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
        <div style={{ display: "flex", fontFamily: DISPLAY, fontWeight: 700, fontSize: wide ? 30 : 38, color: C.flare, letterSpacing: 1, textTransform: "uppercase" }}>
          Puro Humo
        </div>
      </div>
    </div>
  );

  const footer = (
    <div style={{ display: "flex", fontFamily: BODY, fontSize: wide ? 13 : 17, color: C.smoke }}>{t("disclaimer")}</div>
  );

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width,
        height,
        padding: pad,
        backgroundColor: C.ink,
        color: C.chalk,
        gap: wide ? 16 : 24,
      }}
    >
      {header}
      {wide ? (
        <div style={{ display: "flex", flexGrow: 1, gap: 28 }}>
          <div style={{ display: "flex", width: 500, flexShrink: 0 }}>{pitch}</div>
          <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, gap: 16 }}>
            {scoreboard}
            <div style={{ display: "flex", gap: 20 }}>
              {moveList(t("signings"), summary.signings)}
              {moveList(t("departures"), summary.departures)}
            </div>
          </div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, gap: 24 }}>
          {scoreboard}
          <div style={{ display: "flex", gap: 24, height: tall ? 1020 : 520 }}>
            {pitch}
            {bench}
          </div>
          <div style={{ display: "flex", gap: 28 }}>
            {moveList(t("signings"), summary.signings)}
            {moveList(t("departures"), summary.departures)}
          </div>
        </div>
      )}
      <div style={{ display: "flex", flexGrow: 1 }} />
      {footer}
    </div>
  );
}
