/** Path prefix when the site is served from a sub-path (GitHub Pages: "/puro-humo"). */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function withBase(path: string): string {
  return `${BASE_PATH}${path}`;
}

/** Absolute share link for a Build code (works for both static and server builds). */
export function shareUrl(code: string, origin: string): string {
  return `${origin}${BASE_PATH}/b/?c=${code}`;
}
