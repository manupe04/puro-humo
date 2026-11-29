/**
 * Generic club badge: initials on a two-colour shape derived from a hash of the club id.
 * Deliberately unrelated to real crests (see docs/PRODUCT.md, Legal).
 */
const PALETTE = ["#1d4ed8", "#b91c1c", "#047857", "#7c3aed", "#c2410c", "#0f766e", "#a16207", "#be185d", "#334155", "#4d7c0f"];

export function badgeFor(clubId: string, clubName: string) {
  let h = 0;
  for (const ch of clubId) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const a = PALETTE[h % PALETTE.length];
  let b = PALETTE[(h >>> 4) % PALETTE.length];
  if (b === a) b = PALETTE[(PALETTE.indexOf(a) + 3) % PALETTE.length];
  const words = clubName
    .replace(/\(.*?\)/g, "")
    .split(/\s+/)
    .filter((w) => w.length > 2 || /^[A-Z]/.test(w));
  const initials = (words.length > 1 ? words[0][0] + words[1][0] : clubName.slice(0, 2)).toUpperCase();
  return { primary: a, secondary: b, initials, stripe: h % 3 };
}
