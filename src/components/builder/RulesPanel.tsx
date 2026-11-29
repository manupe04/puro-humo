"use client";
import type { BuildSummary } from "@/domain/build";
import type { MessageKey } from "@/i18n/messages";
import { useI18n } from "@/i18n/I18nProvider";

export function RulesPanel({ summary }: { summary: BuildSummary }) {
  const { t } = useI18n();
  const errors = summary.rules.filter((r) => !r.ok && r.severity === "error");
  const missingStarters = summary.starters.some((s) => s === null);
  return (
    <div className={`stat rules ${errors.length ? "neg" : "pos"}`}>
      <span className="stat-label">{t("squadRules")}</span>
      <span className="stat-value small">{errors.length ? errors.map((r) => t(`ruleExcess_${r.kind}` as MessageKey, { n: r.excess })).join(" · ") : t("rulesOk")}</span>
      <ul className="rule-list">
        {summary.rules.map((r) => (
          <li key={r.kind} className={r.ok ? "ok" : r.severity === "error" ? "err" : "warn"}>
            {r.ok ? "✓" : r.severity === "error" ? "✗" : "!"} {t(`rule_${r.kind}` as MessageKey, { count: r.count, limit: r.limit })}
            {r.unverified && <em> ({t("unverified")})</em>}
            {!r.ok && r.severity === "warning" && <> — {t(`ruleExcess_${r.kind}` as MessageKey, { n: r.excess })}</>}
          </li>
        ))}
        {missingStarters && <li className="warn">! {t("incomplete11")}</li>}
      </ul>
      {summary.rules.some((r) => r.kind === "maxForeignStarters") && <p className="muted tiny-text">{t("matchdayApprox")}</p>}
    </div>
  );
}
