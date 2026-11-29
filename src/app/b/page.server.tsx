import type { Metadata } from "next";
import { SharedBuild } from "./SharedBuild";

type Props = { searchParams: Promise<{ c?: string }> };

/** Server build (Vercel): each share link gets its own Open Graph image. */
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { c } = await searchParams;
  if (!c) return {};
  const image = `/api/og?format=og&b=${c}`;
  return {
    openGraph: { images: [{ url: image, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", images: [image] },
  };
}

export default function Page() {
  return <SharedBuild />;
}
