"use client";
import type { BuildSummary } from "@/domain/build";
import { useI18n } from "@/i18n/I18nProvider";
import { formatPct, formatUsd } from "@/lib/format";
import { RulesPanel } from "./RulesPanel";

export function Dashboard({
  summary,
  startingBudgetUsd,
  onBudget,
  readOnly,
}: {
  summary: BuildSummary;
  startingBudgetUsd?: number;
  onBudget?: (usd: number | undefined) => void;
  readOnly?: boolean;
}) {
  const { t, locale } = useI18n();
  const valueDiff = summary.squadValueUsd - summary.realSquadValueUsd;
  const formDiff =
    summary.teamForm !== null && summary.realTeamForm !== null ? summary.teamForm - summary.realTeamForm : null;
  return (
    <section className="dashboard">
      <div className={`stat ${summary.balanceUsd < 0 ? "neg" : "pos"}`}>
        <span className="stat-label">{t("balance")}</span>
        <span className="stat-value">{formatUsd(summary.balanceUsd, locale, { signed: true })}</span>
        <span className="stat-sub">
          {!readOnly ? (
            <label>
              {t("startingBudget")} (M){" "}
              <input
                type="number"
                min={0}
                step={0.5}
                className="tiny"
                value={startingBudgetUsd ? startingBudgetUsd / 1e6 : ""}
                placeholder="0"
                onChange={(e) => onBudget?.(e.target.value ? Number(e.target.value) * 1e6 : undefined)}
              />
            </label>
          ) : startingBudgetUsd ? (
            `${t("startingBudget")}: ${formatUsd(startingBudgetUsd, locale)}`
          ) : null}
        </span>
      </div>
      <div className="stat">
        <span className="stat-label">{t("squadValue")}</span>
        <span className="stat-value">{formatUsd(summary.squadValueUsd, locale)}</span>
        <span className={`stat-sub ${valueDiff < 0 ? "neg" : valueDiff > 0 ? "pos" : ""}`}>
          {formatUsd(valueDiff, locale, { signed: true })} {t("vsReal")}
        </span>
      </div>
      <div className="stat">
        <span className="stat-label">{t("teamForm")}</span>
        <span className="stat-value">{formatPct(summary.teamForm, locale)}</span>
        <span className={`stat-sub ${formDiff !== null && formDiff < 0 ? "neg" : formDiff ? "pos" : ""}`}>
          {summary.teamForm === null ? t("notEnoughData") : `${formatPct(formDiff, locale, { signed: true })} ${t("vsReal")}`}
        </span>
      </div>
      {summary.totalSalaryUsd !== null && (
        <div className="stat">
          <span className="stat-label">{t("totalSalaries")}</span>
          <span className="stat-value">{formatUsd(summary.totalSalaryUsd, locale)}</span>
        </div>
      )}
      <RulesPanel summary={summary} />
    </section>
  );
}
