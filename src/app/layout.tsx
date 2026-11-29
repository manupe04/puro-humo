import type { Metadata } from "next";
import { I18nProvider } from "@/i18n/I18nProvider";
import { Footer, Header } from "@/components/Chrome";
import "./globals.css";

export const metadata: Metadata = {
  title: "Puro Humo",
  description: "Armá el plantel que soñás para tu club y compartilo. Sitio no oficial.",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ??
      (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000"),
  ),
};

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
