import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { ShareCard, SHARE_SIZES, type ShareFormat } from "@/components/share/ShareCard";
import { summarizeBuild } from "@/domain/build";
import { decodeBuild } from "@/domain/buildCodec";
import type { ClubFile, LeagueFile } from "@/data/types";
import type { Locale } from "@/i18n/messages";
import { buildContext } from "@/lib/builder";

/** Server-only (Vercel builds): Open Graph image for a share link. */
export const runtime = "nodejs";

const FONT_FILES = [
  ["Barlow", 400, "barlow/files/barlow-latin-400-normal.woff"],
  ["Barlow", 600, "barlow/files/barlow-latin-600-normal.woff"],
  ["Barlow Condensed", 600, "barlow-condensed/files/barlow-condensed-latin-600-normal.woff"],
  ["Barlow Condensed", 700, "barlow-condensed/files/barlow-condensed-latin-700-normal.woff"],
] as const;

let fontsPromise: Promise<{ name: string; data: Buffer; weight: 400 | 600 | 700; style: "normal" }[]> | null = null;
function loadFonts() {
  fontsPromise ??= Promise.all(
    FONT_FILES.map(async ([name, weight, file]) => ({
      name,
      weight,
      style: "normal" as const,
      data: await readFile(path.join(process.cwd(), "node_modules/@fontsource", file)),
    })),
  );
  return fontsPromise;
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const format = (url.searchParams.get("format") ?? "og") as ShareFormat;
  const locale: Locale = url.searchParams.get("lang") === "en" ? "en" : "es";
  const build = decodeBuild(url.searchParams.get("b") ?? "");
  if (!build || !SHARE_SIZES[format]) return new Response("Invalid build", { status: 400 });

  const base = `${url.origin}${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/data/${build.leagueId}/${build.season}`;
  const [club, league] = (await Promise.all([
    fetch(`${base}/clubs/${build.clubId}.json`).then((r) => r.json()),
    fetch(`${base}/league.json`).then((r) => r.json()),
  ])) as [ClubFile, LeagueFile];
  const summary = summarizeBuild(build, buildContext(club, league));

  return new ImageResponse(<ShareCard club={club} build={build} summary={summary} format={format} locale={locale} />, {
    ...SHARE_SIZES[format],
    fonts: await loadFonts(),
  });
}
