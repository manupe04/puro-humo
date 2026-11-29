# Static hosting on GitHub Pages, with an optional server build

The owner wants the app online on GitHub Pages, which only serves static files. The app therefore builds in two modes from the same code (`next.config.ts`):

- `STATIC_EXPORT=1` (GitHub Pages, `.github/workflows/pages.yml`): `output: "export"`, served under `/<repo>`. Files named `*.server.tsx` are excluded through `pageExtensions`.
- Default (e.g. Vercel): server routes are included. `app/api/og/route.server.tsx` renders a per-Build Open Graph image and `app/b/page.server.tsx` points share links at it.

Share links are `/b/?c=<code>` in both modes (this replaces `/b/<code>` from ADR 0002; nothing had been shared yet). The 9:16 and 1:1 images are rendered in the browser from the same `ShareCard` component the server route uses, so downloads work on static hosting.

## Consequences

- On GitHub Pages every share link shows the same site-wide preview image (`public/og.png`); per-Build previews in WhatsApp/X need the server build.
- Client code must prefix static paths with `withBase()` (`src/lib/basePath.ts`); `next/link` does it automatically.
