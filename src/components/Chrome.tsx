"use client";
import Link from "next/link";
import { useI18n } from "@/i18n/I18nProvider";
import { LOCALES } from "@/i18n/messages";

export function Header() {
  const { t, locale, setLocale } = useI18n();
  return (
    <header className="site-header">
      <Link href="/" className="brand">
        <span className="brand-mark">≋</span> {t("appName")}
      </Link>
      <div className="lang" role="group" aria-label={t("language")}>
        {LOCALES.map((l) => (
          <button key={l} className={l === locale ? "active" : ""} onClick={() => setLocale(l)}>
            {l.toUpperCase()}
          </button>
        ))}
      </div>
    </header>
  );
}

export function Footer() {
  const { t } = useI18n();
  return (
    <footer className="site-footer">
      <p>{t("disclaimer")}</p>
      <p>{t("credits")}</p>
    </footer>
  );
}
