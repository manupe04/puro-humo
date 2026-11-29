import { badgeFor } from "@/lib/badge";

/** Generic badge (never a real crest). */
export function Badge({ clubId, clubName, size = 40 }: { clubId: string; clubName: string; size?: number }) {
  const b = badgeFor(clubId, clubName);
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className="badge">
      <circle cx="20" cy="20" r="19" fill={b.primary} stroke="rgba(243,238,228,0.25)" />
      {b.stripe === 0 && <rect x="0" y="15" width="40" height="10" fill={b.secondary} />}
      {b.stripe === 1 && <path d="M20 1 A19 19 0 0 1 20 39 Z" fill={b.secondary} />}
      {b.stripe === 2 && <circle cx="20" cy="20" r="13" fill={b.secondary} />}
      <text x="20" y="25" textAnchor="middle" fontSize="15" fontWeight="700" fill="#fff" fontFamily="Barlow Condensed, sans-serif">
        {b.initials}
      </text>
    </svg>
  );
}
