import type { Metadata, Viewport } from "next";
import "@fontsource/barlow/400.css";
import "@fontsource/barlow/500.css";
import "@fontsource/barlow/600.css";
import "@fontsource/barlow-condensed/600.css";
import "@fontsource/barlow-condensed/700.css";
import { I18nProvider } from "@/i18n/I18nProvider";
import { Footer, Header } from "@/components/Chrome";
import { BASE_PATH } from "@/lib/basePath";
import "./globals.css";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

export const metadata: Metadata = {
  title: "Puro Humo",
  description: "Armá el plantel que soñás para tu club y compartilo. Sitio no oficial.",
  metadataBase: new URL(siteUrl),
  openGraph: { images: [{ url: `${BASE_PATH}/og.png`, width: 1200, height: 630 }] },
};

export const viewport: Viewport = { themeColor: "#13110e" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-AR">
      <body>
        <I18nProvider>
          <Header />
          <main>{children}</main>
          <Footer />
        </I18nProvider>
      </body>
    </html>
  );
}
