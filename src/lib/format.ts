import type { Locale } from "@/i18n/messages";

/** "US$ 1,5 M" (es-AR) / "US$1.5M" (en). */
export function formatUsd(usd: number, locale: Locale, opts: { signed?: boolean } = {}): string {
  const sign = opts.signed && usd > 0 ? "+" : usd < 0 ? "−" : "";
  const abs = Math.abs(usd);
  const tag = locale === "es" ? "es-AR" : "en-US";
  let body: string;
  if (abs >= 1e6) body = `${new Intl.NumberFormat(tag, { maximumFractionDigits: abs >= 1e8 ? 0 : 2 }).format(abs / 1e6)} M`;
  else if (abs >= 1e3) body = `${new Intl.NumberFormat(tag, { maximumFractionDigits: 0 }).format(abs / 1e3)} mil`;
  else body = new Intl.NumberFormat(tag).format(abs);
  if (locale === "en") body = body.replace(" M", "M").replace(" mil", "K");
  return `${sign}US$${locale === "es" ? " " : ""}${body}`;
}

export function formatPct(value: number | null, locale: Locale, opts: { signed?: boolean } = {}): string {
  if (value === null) return "—";
  const sign = opts.signed && value > 0 ? "+" : value < 0 ? "−" : "";
  return `${sign}${new Intl.NumberFormat(locale === "es" ? "es-AR" : "en-US", { maximumFractionDigits: 1 }).format(Math.abs(value))}%`;
}

/** dd/mm/yyyy in both languages, dd/mm when short. */
export function formatDate(iso: string, short = false): string {
  const [y, m, d] = iso.slice(0, 10).split("-");
  return short ? `${d}/${m}` : `${d}/${m}/${y}`;
}

/** Parses user input like "1.5", "1,5", "1500000" (millions when < 1000). */
export function parseMillions(text: string): number | null {
  const n = Number(text.replace(/\s/g, "").replace(",", "."));
  if (!Number.isFinite(n) || n < 0) return null;
  return n < 1000 ? Math.round(n * 1e6) : Math.round(n);
}
