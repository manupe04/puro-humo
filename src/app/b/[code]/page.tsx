import type { Metadata } from "next";
import { SharedBuild } from "./SharedBuild";

type Props = { params: Promise<{ code: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code } = await params;
  const image = `/api/og?format=og&b=${code}`;
  return {
    title: "Puro Humo",
    description: "Un humo armado en Puro Humo. Sitio no oficial.",
    openGraph: { images: [{ url: image, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", images: [image] },
  };
}

export default async function Page({ params }: Props) {
  const { code } = await params;
  return <SharedBuild code={code} />;
}
