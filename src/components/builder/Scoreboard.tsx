"use client";
import { AlertTriangle, Check, ChevronDown, X } from "lucide-react";
import { useState } from "react";
import type { BuildSummary } from "@/domain/build";
import type { MessageKey } from "@/i18n/messages";
import { useI18n } from "@/i18n/I18nProvider";
import { formatPct, formatUsd } from "@/lib/format";

/** Sticky band with the Build's totals and Squad rules status. */
export function Scoreboard({
  summary,
  estimatedCount,
  startingBudgetUsd,
  onBudget,
  readOnly,
}: {
  summary: BuildSummary;
  /** How many players in the squad are valued with an Estimated value. */
  estimatedCount: number;
  startingBudgetUsd?: number;
  onBudget?: (usd: number | undefined) => void;
  readOnly?: boolean;
}) {
  const { t, locale } = useI18n();
  const [open, setOpen] = useState(false);
  const errors = summary.rules.filter((r) => !r.ok && r.severity === "error");
  const missingStarters = summary.starters.some((s) => s === null);
  const valueDiff = summary.squadValueUsd - summary.realSquadValueUsd;
  const formDiff =
    summary.teamForm !== null && summary.realTeamForm !== null ? summary.teamForm - summary.realTeamForm : null;
  const tone = (n: number | null) => (n === null || n === 0 ? "" : n > 0 ? "pos" : "neg");

  return (
    <section className="scoreboard" aria-label={t("squadRules")}>
      <div className="score-row">
        <div className="score">
          <div className="score-label">{t("balance")}</div>
          <div className={`score-value ${tone(summary.balanceUsd)}`}>{formatUsd(summary.balanceUsd, locale, { signed: true })}</div>
          <div className="score-sub">
            {readOnly ? (
              startingBudgetUsd ? `${t("startingBudget")}: ${formatUsd(startingBudgetUsd, locale)}` : " "
            ) : (
              <label>
                {t("startingBudget")}
                <input
                  type="number"
                  min={0}
                  step={0.5}
                  inputMode="decimal"
                  aria-label={`${t("startingBudget")} (M US$)`}
                  placeholder="0 M"
                  value={startingBudgetUsd ? startingBudgetUsd / 1e6 : ""}
                  onChange={(e) => onBudget?.(e.target.value ? Number(e.target.value) * 1e6 : undefined)}
                />
              </label>
            )}
          </div>
        </div>
        <div className="score">
          <div className="score-label">{t("squadValue")}</div>
          <div className="score-value">{formatUsd(summary.squadValueUsd, locale)}</div>
          <div className="score-sub" title={estimatedCount ? t("includesEstimates", { n: estimatedCount }) : undefined}>
            <span className={tone(valueDiff)}>{formatUsd(valueDiff, locale, { signed: true })}</span> {t("vsReal")}
            {estimatedCount > 0 && <> · {t("includesEstimates", { n: estimatedCount })}</>}
          </div>
        </div>
        <div className="score">
          <div className="score-label">{t("teamForm")}</div>
          <div className="score-value">{formatPct(summary.teamForm, locale)}</div>
          <div className="score-sub">
            {summary.teamForm === null ? (
              t("notEnoughData")
            ) : (
              <>
                <span className={tone(formDiff)}>{formatPct(formDiff, locale, { signed: true })}</span> {t("vsReal")}
              </>
            )}
          </div>
        </div>
        <div className="score">
          <div className="score-label">{t("squadRules")}</div>
          <button className={`rules-toggle ${errors.length ? "neg" : "pos"}`} aria-expanded={open} onClick={() => setOpen(!open)}>
            {errors.length ? <X size={18} strokeWidth={2.25} /> : <Check size={18} strokeWidth={2.25} />}
            <span>
              {errors.length
                ? errors.map((r) => t(`ruleExcess_${r.kind}` as MessageKey, { n: r.excess })).join(" · ")
                : t("rulesOk")}
            </span>
            <ChevronDown size={16} strokeWidth={1.75} className="muted" />
          </button>
          {missingStarters && <div className="score-sub warn">{t("incomplete11")}</div>}
        </div>
      </div>
      {open && (
        <ul className="rules-detail">
          {summary.rules.map((r) => (
            <li key={r.kind} className={r.ok ? "pos" : r.severity === "error" ? "neg" : "warn"}>
              {r.ok ? <Check size={15} /> : r.severity === "error" ? <X size={15} /> : <AlertTriangle size={15} />}
              <span className="num">{t(`rule_${r.kind}` as MessageKey, { count: r.count, limit: r.limit })}</span>
              {r.unverified && <em className="muted">({t("unverified")})</em>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
