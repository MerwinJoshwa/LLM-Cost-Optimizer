"use client";

import Link from "next/link";
import { useState } from "react";
import {
  CheckCircle2,
  AlertTriangle,
  Share2,
  Copy,
  Check,
  ExternalLink,
  Bell,
  ShieldCheck,
  Mail,
} from "lucide-react";
import type { PortfolioOptimizationResult } from "../../types/optimization";
import type { Workload } from "../../types/workload";
import { formatExactNumber, formatUsd } from "../../lib/format";
import { StrategyWaterfallChart } from "../charts/cost-charts";

type Props = {
  workloads: Workload[];
  optimization: PortfolioOptimizationResult;
  sessionId: string | null;
  onUpdateWorkload: (id: string, patch: Partial<Workload>) => void;
};

export default function StrategyWorkbench({
  workloads,
  optimization,
  sessionId,
  onUpdateWorkload,
}: Props) {
  const [reportTitle, setReportTitle] = useState(
    "Meterline LLM Cost Optimization Report"
  );
  const [reportEmail, setReportEmail] = useState("");
  const [reportCompany, setReportCompany] = useState("");
  const [reportRole, setReportRole] = useState("");
  const [reportSpendBand, setReportSpendBand] = useState("");
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState("");
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [emailSentNote, setEmailSentNote] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [contactEmail, setContactEmail] = useState("");
  const [contactCompany, setContactCompany] = useState("");
  const [contactRole, setContactRole] = useState("");
  const [contactSpendBand, setContactSpendBand] = useState("");
  const [contactNotes, setContactNotes] = useState("");
  const [contactStatus, setContactStatus] = useState<{
    type: "idle" | "loading" | "success" | "error";
    message?: string;
  }>({ type: "idle" });

  const [alertEmail, setAlertEmail] = useState("");
  const [alertStatus, setAlertStatus] = useState<{
    type: "idle" | "loading" | "success" | "error";
    message?: string;
  }>({ type: "idle" });

  async function handleGenerateReport(e: React.FormEvent) {
    e.preventDefault();
    setReportLoading(true);
    setReportError("");
    setShareUrl(null);
    setEmailSentNote(null);

    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: reportTitle,
          sessionId,
          workloads,
          email: reportEmail.trim() || undefined,
          company: reportCompany.trim() || undefined,
          role: reportRole.trim() || undefined,
          monthlySpendBand: reportSpendBand || undefined,
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || "Could not generate report.");
      }
      setShareUrl(result.url);
      if (result.emailDelivery?.sent) {
        setEmailSentNote(
          "A copy of this report link has been emailed via Resend."
        );
      } else if (reportEmail.trim()) {
        setEmailSentNote(
          result.emailDelivery?.reason ||
            "Report link created. Transactional email is not configured on this server."
        );
      }
    } catch (err) {
      setReportError(
        err instanceof Error ? err.message : "Could not generate report."
      );
    } finally {
      setReportLoading(false);
    }
  }

  async function handleCopyUrl() {
    if (!shareUrl) return;
    const full = `${window.location.origin}${shareUrl}`;
    await navigator.clipboard.writeText(full).catch(() => undefined);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleNotificationSubmit(
    e: React.FormEvent,
    requestType: "committed_use_contact" | "price_drop_alert"
  ) {
    e.preventDefault();
    const isCommitted = requestType === "committed_use_contact";
    const email = isCommitted ? contactEmail : alertEmail;
    const setStatus = isCommitted ? setContactStatus : setAlertStatus;

    setStatus({ type: "loading" });

    try {
      const providers = Array.from(new Set(workloads.map((w) => w.provider)));
      const response = await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestType,
          email,
          company: isCommitted ? contactCompany || null : null,
          role: isCommitted ? contactRole || null : null,
          monthlySpendBand: isCommitted ? contactSpendBand || null : null,
          estimatedMonthlySpend: optimization.baselineMonthlyCost,
          estimatedMonthlySavings: optimization.totalMonthlySavings,
          providers,
          notes: isCommitted ? contactNotes || null : null,
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || "Request failed.");
      }
      setStatus({ type: "success", message: result.message });
      if (isCommitted) {
        setContactEmail("");
        setContactCompany("");
        setContactRole("");
        setContactSpendBand("");
        setContactNotes("");
      } else {
        setAlertEmail("");
      }
    } catch (err) {
      setStatus({
        type: "error",
        message: err instanceof Error ? err.message : "Request failed.",
      });
    }
  }

  if (workloads.length === 0) {
    return null;
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#e4e1d8] pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0f5c6e]">
            Deterministic Optimization Engine
          </p>
          <h2 className="mt-1 text-xl font-semibold text-[#14171a]">
            Baseline vs. Optimized Spend Comparison
          </h2>
          <p className="mt-0.5 text-sm text-[#464e56]">
            Strategies run in strict sequential order so no dollar is counted
            twice.
          </p>
        </div>
        <Link
          href="/dashboard"
          className="rounded-md border border-[#cfcbc0] bg-white px-3.5 py-2 text-sm font-medium text-[#14171a] hover:bg-[#f3f1ec]"
        >
          Open Cost Dashboard
        </Link>
      </div>

      {/* Top financial comparison summary */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-[#e4e1d8] bg-white p-4">
          <p className="text-xs font-medium text-[#656e78]">
            Baseline Monthly Spend
          </p>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-[#14171a]">
            {formatUsd(optimization.baselineMonthlyCost)}
          </p>
          <p className="mt-1 text-xs tabular-nums text-[#656e78]">
            {formatUsd(optimization.baselineAnnualCost)} / year
          </p>
        </div>

        <div className="rounded-lg border border-[#e4e1d8] bg-white p-4">
          <p className="text-xs font-medium text-[#656e78]">
            Projected Optimized Spend
          </p>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-[#0f5c6e]">
            {formatUsd(optimization.optimizedMonthlyCost)}
          </p>
          <p className="mt-1 text-xs tabular-nums text-[#656e78]">
            {formatUsd(optimization.optimizedAnnualCost)} / year
          </p>
        </div>

        <div className="rounded-lg border border-[#b8e3cd] bg-[#ecf8f2] p-4">
          <p className="text-xs font-medium text-[#145a3a]">
            Applied Monthly Savings
          </p>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-[#145a3a]">
            {formatUsd(optimization.totalMonthlySavings)}
          </p>
          <p className="mt-1 text-xs tabular-nums text-[#145a3a]">
            {optimization.totalSavingsPercentage.toFixed(1)}% reduction (
            {formatUsd(optimization.totalAnnualSavings)}/yr)
          </p>
        </div>

        <div className="rounded-lg border border-[#e4e1d8] bg-white p-4">
          <p className="text-xs font-medium text-[#656e78]">
            Optional Unapproved Potential
          </p>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-[#14171a]">
            {formatUsd(optimization.potentialUnapprovedMonthlySavings)}
          </p>
          <p className="mt-1 text-xs text-[#656e78]">
            Requires explicit downgrade/routing opt-in below
          </p>
        </div>
      </div>

      {/* Waterfall + Strategy aggregate table */}
      <div className="grid gap-6 lg:grid-cols-2">
        <StrategyWaterfallChart optimization={optimization} />

        <div className="rounded-lg border border-[#e4e1d8] bg-white p-5">
          <h3 className="text-sm font-semibold text-[#14171a]">
            Strategy Savings Breakdown
          </h3>
          <p className="text-xs text-[#656e78]">
            Evaluated in order: Downgrade → Caching → Batch → Routing →
            Committed-Use
          </p>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#e4e1d8] text-xs text-[#656e78]">
                  <th className="py-2 pr-3 font-medium">Strategy</th>
                  <th className="py-2 px-3 font-medium text-right">
                    Monthly Savings
                  </th>
                  <th className="py-2 pl-3 font-medium text-right">
                    Annualized
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f3f1ec] tabular-nums">
                {optimization.strategyBreakdown.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 pr-3 text-[#14171a]">
                      {item.label}
                    </td>
                    <td className="py-2.5 px-3 text-right font-medium text-[#145a3a]">
                      {item.monthlySavings > 0
                        ? `-${formatUsd(item.monthlySavings)}`
                        : "$0.00"}
                    </td>
                    <td className="py-2.5 pl-3 text-right text-[#464e56]">
                      {item.annualSavings > 0
                        ? `-${formatUsd(item.annualSavings)}`
                        : "$0.00"}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-[#cfcbc0] font-semibold tabular-nums">
                  <td className="pt-3 pr-3 text-[#14171a]">Total Savings</td>
                  <td className="pt-3 px-3 text-right text-[#145a3a]">
                    -{formatUsd(optimization.totalMonthlySavings)}
                  </td>
                  <td className="pt-3 pl-3 text-right text-[#145a3a]">
                    -{formatUsd(optimization.totalAnnualSavings)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>

      {/* Per-workload interactive controls & Top 3 model comparison */}
      <div className="space-y-4">
        <h3 className="text-base font-semibold text-[#14171a]">
          Workload-Level Strategy Controls & Top 3 Model Options
        </h3>

        {optimization.workloads.map((res) => {
          const sourceWorkload = workloads.find(
            (w) => w.id === res.workloadId
          );
          if (!sourceWorkload) return null;

          const {
            modelDowngrade,
            promptCaching,
            batchProcessing,
            smartRouting,
            committedUse,
          } = res.strategies;

          return (
            <article
              key={res.workloadId}
              className="rounded-lg border border-[#e4e1d8] bg-white p-5 space-y-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#f3f1ec] pb-4">
                <div>
                  <h4 className="text-base font-semibold text-[#14171a]">
                    {res.workloadName}
                  </h4>
                  <p className="text-xs text-[#656e78]">
                    {res.provider} ·{" "}
                    <span className="font-mono">{res.model}</span> ·{" "}
                    {formatExactNumber(sourceWorkload.monthlyInputTokens)} in /{" "}
                    {formatExactNumber(sourceWorkload.monthlyOutputTokens)} out
                    tokens · {formatExactNumber(sourceWorkload.requestsPerMonth)}{" "}
                    reqs/mo
                  </p>
                </div>

                <div className="flex items-center gap-6 tabular-nums text-right">
                  <div>
                    <p className="text-[11px] uppercase tracking-wide text-[#656e78]">
                      Baseline
                    </p>
                    <p className="text-sm font-semibold text-[#14171a]">
                      {formatUsd(res.baselineMonthlyCost)}/mo
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-wide text-[#656e78]">
                      Optimized
                    </p>
                    <p className="text-sm font-semibold text-[#0f5c6e]">
                      {formatUsd(res.finalOptimizedMonthlyCost)}/mo
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-wide text-[#145a3a]">
                      Savings
                    </p>
                    <p className="text-sm font-semibold text-[#145a3a]">
                      -{formatUsd(res.totalMonthlySavings)} (
                      {res.totalSavingsPercentage.toFixed(1)}%)
                    </p>
                  </div>
                </div>
              </div>

              {/* Top 3 Model Options Comparison */}
              {res.topModelOptions.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#464e56]">
                    Top 3 Model Options (Price, Quality Tier & Trade-off)
                  </p>
                  <div className="grid gap-3 md:grid-cols-3">
                    {res.topModelOptions.map((opt) => (
                      <div
                        key={`${opt.provider}-${opt.model}`}
                        className={`rounded-md border p-3 text-xs space-y-1.5 ${
                          opt.isRecommended
                            ? "border-[#0f5c6e] bg-[#e7f3f5]/60"
                            : "border-[#e4e1d8] bg-[#faf9f6]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#14171a]">
                            {opt.provider} · {opt.displayName}
                          </span>
                          <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-medium uppercase text-[#464e56] border border-[#e4e1d8]">
                            {opt.tier}
                          </span>
                        </div>
                        <div className="flex items-baseline justify-between tabular-nums">
                          <span className="text-sm font-semibold text-[#14171a]">
                            {formatUsd(opt.monthlyCost)}/mo
                          </span>
                          {opt.monthlySavingsVsBaseline > 0 ? (
                            <span className="font-medium text-[#145a3a]">
                              -{formatUsd(opt.monthlySavingsVsBaseline)} (
                              {opt.savingsPercentage.toFixed(0)}%)
                            </span>
                          ) : (
                            <span className="text-[#656e78]">Current</span>
                          )}
                        </div>
                        <p className="text-[11px] leading-relaxed text-[#464e56]">
                          {opt.tradeOff}
                        </p>
                        {!opt.isCurrent && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateWorkload(sourceWorkload.id, {
                                downgradeApproved: true,
                                approvedDowngradeProvider: opt.provider,
                                approvedDowngradeModel: opt.model,
                              })
                            }
                            className="mt-1 text-[11px] font-semibold text-[#0f5c6e] hover:underline"
                          >
                            Apply {opt.model} as downgrade target
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid gap-4 md:grid-cols-2">
                {/* Strategy 1: Model downgrade */}
                <div className="rounded-md border border-[#e4e1d8] bg-[#faf9f6] p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-[#464e56]">
                      1. Model Downgrade
                    </span>
                    <span className="tabular-nums text-xs font-semibold text-[#145a3a]">
                      {modelDowngrade.applied
                        ? `-${formatUsd(modelDowngrade.appliedSavings)}/mo`
                        : modelDowngrade.potentialSavings > 0
                          ? `${formatUsd(modelDowngrade.potentialSavings)}/mo potential`
                          : "No downgrade"}
                    </span>
                  </div>

                  {modelDowngrade.recommendedModel ? (
                    <>
                      <p className="text-xs text-[#14171a]">
                        <strong>{modelDowngrade.originalModel}</strong> →{" "}
                        <strong className="font-mono">
                          {modelDowngrade.recommendedProvider} /{" "}
                          {modelDowngrade.recommendedModel}
                        </strong>{" "}
                        ({modelDowngrade.savingsPercentage.toFixed(1)}% lower)
                      </p>
                      <p className="text-xs text-[#464e56]">
                        {modelDowngrade.rationale}
                      </p>
                      <div className="flex items-start gap-1.5 rounded border border-[#f3dc96] bg-[#fef9e7] p-2 text-[11px] text-[#854d0e]">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>{modelDowngrade.qualityCaveat}</span>
                      </div>
                      <label className="flex items-center gap-2 pt-1 text-xs font-medium text-[#14171a]">
                        <input
                          type="checkbox"
                          checked={Boolean(sourceWorkload.downgradeApproved)}
                          onChange={(e) =>
                            onUpdateWorkload(sourceWorkload.id, {
                              downgradeApproved: e.target.checked,
                            })
                          }
                          className="h-4 w-4 accent-[#0f5c6e]"
                        />
                        Approve model downgrade (include in savings)
                      </label>
                    </>
                  ) : (
                    <p className="text-xs text-[#656e78]">
                      {modelDowngrade.rationale}
                    </p>
                  )}
                </div>

                {/* Strategy 2: Prompt caching */}
                <div className="rounded-md border border-[#e4e1d8] bg-[#faf9f6] p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-[#464e56]">
                      2. Prompt Caching
                    </span>
                    <span className="tabular-nums text-xs font-semibold text-[#145a3a]">
                      {promptCaching.applied
                        ? `-${formatUsd(promptCaching.appliedSavings)}/mo`
                        : "$0.00/mo"}
                    </span>
                  </div>

                  <label className="flex items-center gap-2 text-xs font-medium text-[#14171a]">
                    <input
                      type="checkbox"
                      checked={sourceWorkload.cachingEligible}
                      onChange={(e) =>
                        onUpdateWorkload(sourceWorkload.id, {
                          cachingEligible: e.target.checked,
                        })
                      }
                      className="h-4 w-4 accent-[#0f5c6e]"
                    />
                    Workload has repeatable prompt prefix
                  </label>

                  {sourceWorkload.cachingEligible && (
                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <label className="text-[11px] text-[#464e56]">
                        Cacheable share (
                        {Math.round(promptCaching.cacheableInputShare * 100)}%)
                        <input
                          type="range"
                          min="10"
                          max="95"
                          step="5"
                          value={Math.round(
                            (sourceWorkload.cacheableInputShare ?? 0.65) * 100
                          )}
                          onChange={(e) =>
                            onUpdateWorkload(sourceWorkload.id, {
                              cacheableInputShare: Number(e.target.value) / 100,
                            })
                          }
                          className="mt-1 w-full accent-[#0f5c6e]"
                        />
                      </label>
                      <label className="text-[11px] text-[#464e56]">
                        Cache hit rate (
                        {Math.round(promptCaching.cacheHitRate * 100)}%)
                        <input
                          type="range"
                          min="10"
                          max="95"
                          step="5"
                          value={Math.round(
                            (sourceWorkload.cacheHitRate ?? 0.8) * 100
                          )}
                          onChange={(e) =>
                            onUpdateWorkload(sourceWorkload.id, {
                              cacheHitRate: Number(e.target.value) / 100,
                            })
                          }
                          className="mt-1 w-full accent-[#0f5c6e]"
                        />
                      </label>
                    </div>
                  )}

                  {!promptCaching.applied &&
                    promptCaching.limitations.length > 0 && (
                      <p className="text-[11px] text-[#656e78]">
                        {promptCaching.limitations[0]}
                      </p>
                    )}

                  {promptCaching.applied && (
                    <p className="text-[11px] text-[#464e56] tabular-nums">
                      Reads: {formatExactNumber(promptCaching.cacheReadTokens)}{" "}
                      · Writes:{" "}
                      {formatExactNumber(promptCaching.cacheWriteTokens)} ·
                      Uncached:{" "}
                      {formatExactNumber(promptCaching.uncachedInputTokens)}
                    </p>
                  )}
                </div>

                {/* Strategy 3: Batch processing */}
                <div className="rounded-md border border-[#e4e1d8] bg-[#faf9f6] p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-[#464e56]">
                      3. Batch Processing
                    </span>
                    <span className="tabular-nums text-xs font-semibold text-[#145a3a]">
                      {batchProcessing.applied
                        ? `-${formatUsd(batchProcessing.appliedSavings)}/mo`
                        : "$0.00/mo"}
                    </span>
                  </div>

                  <label className="flex items-center gap-2 text-xs font-medium text-[#14171a]">
                    <input
                      type="checkbox"
                      checked={sourceWorkload.batchEligible}
                      onChange={(e) =>
                        onUpdateWorkload(sourceWorkload.id, {
                          batchEligible: e.target.checked,
                          latencyTolerance: e.target.checked
                            ? "flexible_24h"
                            : "realtime",
                        })
                      }
                      className="h-4 w-4 accent-[#0f5c6e]"
                    />
                    Tolerates up to 24h async batch window
                  </label>

                  {sourceWorkload.batchEligible && (
                    <label className="block text-[11px] text-[#464e56]">
                      Batch-eligible volume share (
                      {Math.round(batchProcessing.batchEligibleShare * 100)}%)
                      <input
                        type="range"
                        min="10"
                        max="100"
                        step="10"
                        value={Math.round(
                          (sourceWorkload.batchEligibleShare ?? 1) * 100
                        )}
                        onChange={(e) =>
                          onUpdateWorkload(sourceWorkload.id, {
                            batchEligibleShare: Number(e.target.value) / 100,
                          })
                        }
                        className="mt-1 w-full accent-[#0f5c6e]"
                      />
                    </label>
                  )}

                  {batchProcessing.status === "skipped_conflict" ? (
                    <p className="text-[11px] text-[#854d0e]">
                      {batchProcessing.limitations[0]}
                    </p>
                  ) : (
                    batchProcessing.assumptions[0] && (
                      <p className="text-[11px] text-[#464e56]">
                        {batchProcessing.assumptions[0]}
                      </p>
                    )
                  )}
                </div>

                {/* Strategy 4: Smart routing */}
                <div className="rounded-md border border-[#e4e1d8] bg-[#faf9f6] p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-[#464e56]">
                      4. Smart Routing
                    </span>
                    <span className="tabular-nums text-xs font-semibold text-[#145a3a]">
                      {smartRouting.applied
                        ? `-${formatUsd(smartRouting.appliedSavings)}/mo`
                        : smartRouting.potentialSavings > 0
                          ? `${formatUsd(smartRouting.potentialSavings)}/mo potential`
                          : "$0.00/mo"}
                    </span>
                  </div>

                  {smartRouting.segments.length > 0 ? (
                    <>
                      <label className="flex items-center gap-2 text-xs font-medium text-[#14171a]">
                        <input
                          type="checkbox"
                          checked={Boolean(sourceWorkload.routingEnabled)}
                          onChange={(e) =>
                            onUpdateWorkload(sourceWorkload.id, {
                              routingEnabled: e.target.checked,
                            })
                          }
                          className="h-4 w-4 accent-[#0f5c6e]"
                        />
                        Enable segment-aware routing (50% / 35% / 15%)
                      </label>

                      <div className="space-y-1 text-[11px] text-[#464e56]">
                        {smartRouting.segments.map((seg) => (
                          <div
                            key={seg.tier}
                            className="flex items-center justify-between tabular-nums"
                          >
                            <span>
                              {Math.round(seg.share * 100)}% {seg.tier} (
                              <span className="font-mono">{seg.model}</span>)
                            </span>
                            <span className="font-medium text-[#14171a]">
                              {formatUsd(seg.segmentCost)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <p className="text-xs text-[#656e78]">
                      {smartRouting.assumptions[0] ?? smartRouting.tradeOffs[0]}
                    </p>
                  )}
                </div>
              </div>

              {/* Strategy 5: Committed-use */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#e4e1d8] bg-[#faf9f6] px-4 py-3 text-xs">
                <div>
                  <span className="font-semibold uppercase tracking-wide text-[#464e56]">
                    5. Meterline Committed-Use (20%):
                  </span>{" "}
                  <span className="text-[#464e56]">
                    Applied to remaining post-optimization spend of{" "}
                    <strong className="tabular-nums text-[#14171a]">
                      {formatUsd(committedUse.applicableBaseline)}
                    </strong>
                    .
                  </span>
                </div>
                <span className="tabular-nums font-semibold text-[#145a3a]">
                  {committedUse.applied
                    ? `-${formatUsd(committedUse.appliedSavings)}/mo`
                    : "$0.00/mo"}
                </span>
              </div>
            </article>
          );
        })}
      </div>

      {/* Conversion & Honest Outcome Section */}
      {optimization.conversionState === "high_savings" && (
        <div className="rounded-lg border border-[#0f5c6e]/30 bg-[#e7f3f5] p-6 space-y-4">
          <div className="max-w-2xl space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0f5c6e]">
              High-Value Savings Opportunity
            </p>
            <h3 className="text-xl font-semibold text-[#14171a]">
              Save {formatUsd(optimization.totalMonthlySavings)}/month (
              {formatUsd(optimization.totalAnnualSavings)}/year) with Meterline
              Committed-Use
            </h3>
            <p className="text-sm text-[#464e56]">
              Your workloads qualify for meaningful savings, including{" "}
              <strong className="tabular-nums">
                {formatUsd(
                  optimization.strategyBreakdown.find(
                    (s) => s.id === "committed_use"
                  )?.monthlySavings ?? 0
                )}
                /mo
              </strong>{" "}
              from the flat 20% Meterline committed-use reduction applied to
              post-optimization spend. Book a technical review — no billing or
              purchase occurs here.
            </p>
          </div>

          <form
            onSubmit={(e) =>
              handleNotificationSubmit(e, "committed_use_contact")
            }
            className="grid gap-3 pt-2 sm:grid-cols-2 lg:grid-cols-4"
          >
            <input
              type="email"
              required
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              placeholder="Work email *"
              aria-label="Work email for committed-use inquiry"
              className="rounded-md border border-[#cfcbc0] bg-white px-3 py-2 text-sm text-[#14171a]"
            />
            <input
              type="text"
              value={contactCompany}
              onChange={(e) => setContactCompany(e.target.value)}
              placeholder="Company (optional)"
              aria-label="Company name"
              className="rounded-md border border-[#cfcbc0] bg-white px-3 py-2 text-sm text-[#14171a]"
            />
            <input
              type="text"
              value={contactRole}
              onChange={(e) => setContactRole(e.target.value)}
              placeholder="Role (e.g. CTO, Staff Eng)"
              aria-label="Your role"
              className="rounded-md border border-[#cfcbc0] bg-white px-3 py-2 text-sm text-[#14171a]"
            />
            <select
              value={contactSpendBand}
              onChange={(e) => setContactSpendBand(e.target.value)}
              aria-label="Monthly LLM spend band"
              className="rounded-md border border-[#cfcbc0] bg-white px-3 py-2 text-sm text-[#14171a]"
            >
              <option value="">Monthly LLM spend band (optional)</option>
              <option value="under_1k">Under $1,000 / mo</option>
              <option value="1k_5k">$1,000 – $5,000 / mo</option>
              <option value="5k_25k">$5,000 – $25,000 / mo</option>
              <option value="25k_plus">$25,000+ / mo</option>
            </select>
            <input
              type="text"
              value={contactNotes}
              onChange={(e) => setContactNotes(e.target.value)}
              placeholder="Optional notes (latency constraints, compliance)"
              aria-label="Optional notes"
              className="rounded-md border border-[#cfcbc0] bg-white px-3 py-2 text-sm text-[#14171a] sm:col-span-2 lg:col-span-3"
            />
            <button
              type="submit"
              disabled={contactStatus.type === "loading"}
              className="rounded-md bg-[#0f5c6e] px-4 py-2 text-sm font-medium text-white hover:bg-[#0b4755] disabled:opacity-60"
            >
              {contactStatus.type === "loading"
                ? "Submitting..."
                : "Request committed-use review"}
            </button>
          </form>

          {contactStatus.message && (
            <p
              className={`text-xs font-medium ${
                contactStatus.type === "success"
                  ? "text-[#145a3a]"
                  : "text-red-700"
              }`}
            >
              {contactStatus.message}
            </p>
          )}
        </div>
      )}

      {optimization.conversionState === "no_significant_savings" && (
        <div className="rounded-lg border border-[#e4e1d8] bg-white p-6 space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-[#145a3a]">
              <CheckCircle2 className="h-4 w-4" />
              <p className="text-xs font-semibold uppercase tracking-wider">
                Workload Already Well-Optimized
              </p>
            </div>
            <h3 className="text-lg font-semibold text-[#14171a]">
              No major optimization savings found (under $50/month)
            </h3>
            <p className="text-sm text-[#464e56]">
              Based on verified token rates and your constraints, total
              projected savings are{" "}
              <strong className="tabular-nums">
                {formatUsd(optimization.totalMonthlySavings)}/mo
              </strong>
              . Meterline does not invent savings — your spend is already near
              the cost floor for your models and latency requirements.
            </p>
          </div>

          <form
            onSubmit={(e) => handleNotificationSubmit(e, "price_drop_alert")}
            className="flex flex-wrap items-center gap-3 pt-1"
          >
            <input
              type="email"
              required
              value={alertEmail}
              onChange={(e) => setAlertEmail(e.target.value)}
              placeholder="Email me when prices drop for my stack"
              aria-label="Email for provider price-drop notifications"
              className="min-w-[260px] flex-1 rounded-md border border-[#cfcbc0] bg-[#faf9f6] px-3 py-2 text-sm text-[#14171a]"
            />
            <button
              type="submit"
              disabled={alertStatus.type === "loading"}
              className="inline-flex items-center gap-2 rounded-md border border-[#cfcbc0] bg-white px-4 py-2 text-sm font-medium text-[#14171a] hover:bg-[#f3f1ec]"
            >
              <Bell className="h-4 w-4 text-[#0f5c6e]" />
              {alertStatus.type === "loading"
                ? "Saving..."
                : "Tell me when prices drop"}
            </button>
          </form>

          {alertStatus.message && (
            <p
              className={`text-xs font-medium ${
                alertStatus.type === "success"
                  ? "text-[#145a3a]"
                  : "text-red-700"
              }`}
            >
              {alertStatus.message}
            </p>
          )}
        </div>
      )}

      {optimization.conversionState === "standard_savings" && (
        <div className="rounded-lg border border-[#e4e1d8] bg-white p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 max-w-xl">
            <h3 className="text-sm font-semibold text-[#14171a]">
              Projected savings: {formatUsd(optimization.totalMonthlySavings)}/mo
              ({formatUsd(optimization.totalAnnualSavings)}/yr)
            </h3>
            <p className="text-xs text-[#464e56]">
              Want to track future provider token price drops for these models?
            </p>
          </div>

          <form
            onSubmit={(e) => handleNotificationSubmit(e, "price_drop_alert")}
            className="flex flex-wrap items-center gap-2"
          >
            <input
              type="email"
              required
              value={alertEmail}
              onChange={(e) => setAlertEmail(e.target.value)}
              placeholder="Email for price-drop alerts"
              aria-label="Email for price-drop alerts"
              className="rounded-md border border-[#cfcbc0] bg-[#faf9f6] px-3 py-1.5 text-sm text-[#14171a]"
            />
            <button
              type="submit"
              disabled={alertStatus.type === "loading"}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#cfcbc0] bg-white px-3.5 py-1.5 text-sm font-medium text-[#14171a] hover:bg-[#f3f1ec]"
            >
              <Bell className="h-3.5 w-3.5 text-[#0f5c6e]" />
              Notify me
            </button>
            {alertStatus.message && (
              <span
                className={`w-full text-xs ${
                  alertStatus.type === "success"
                    ? "text-[#145a3a]"
                    : "text-red-700"
                }`}
              >
                {alertStatus.message}
              </span>
            )}
          </form>
        </div>
      )}

      {/* Save & Share Privacy-Safe Public Report */}
      <form
        onSubmit={handleGenerateReport}
        className="rounded-lg border border-[#e4e1d8] bg-white p-5 space-y-4"
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#0f5c6e]" />
            <h3 className="text-sm font-semibold text-[#14171a]">
              Save & Share Privacy-Safe Public Report
            </h3>
          </div>
          <p className="text-xs text-[#464e56]">
            Creates a shareable public URL with an Open Graph savings preview.
            Enter an email optionally to receive the link via Resend — emails,
            company names, roles, and API secrets are always stripped from the
            public URL.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <input
            type="text"
            value={reportTitle}
            onChange={(e) => setReportTitle(e.target.value)}
            maxLength={120}
            placeholder="Report title"
            aria-label="Report title"
            className="rounded-md border border-[#cfcbc0] bg-[#faf9f6] px-3 py-2 text-sm text-[#14171a]"
          />
          <input
            type="email"
            value={reportEmail}
            onChange={(e) => setReportEmail(e.target.value)}
            placeholder="Email to send link (optional)"
            aria-label="Optional email to save and send report link"
            className="rounded-md border border-[#cfcbc0] bg-[#faf9f6] px-3 py-2 text-sm text-[#14171a]"
          />
          <input
            type="text"
            value={reportCompany}
            onChange={(e) => setReportCompany(e.target.value)}
            placeholder="Company name (optional, private)"
            aria-label="Optional company name"
            className="rounded-md border border-[#cfcbc0] bg-[#faf9f6] px-3 py-2 text-sm text-[#14171a]"
          />
          <input
            type="text"
            value={reportRole}
            onChange={(e) => setReportRole(e.target.value)}
            placeholder="Your role (optional, private)"
            aria-label="Optional role"
            className="rounded-md border border-[#cfcbc0] bg-[#faf9f6] px-3 py-2 text-sm text-[#14171a]"
          />
          <select
            value={reportSpendBand}
            onChange={(e) => setReportSpendBand(e.target.value)}
            aria-label="Optional monthly LLM spend band"
            className="rounded-md border border-[#cfcbc0] bg-[#faf9f6] px-3 py-2 text-sm text-[#14171a]"
          >
            <option value="">Monthly LLM spend band (optional)</option>
            <option value="under_1k">Under $1,000 / mo</option>
            <option value="1k_5k">$1,000 – $5,000 / mo</option>
            <option value="5k_25k">$5,000 – $25,000 / mo</option>
            <option value="25k_plus">$25,000+ / mo</option>
          </select>
          <button
            type="submit"
            disabled={reportLoading}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-[#14171a] px-4 py-2 text-sm font-medium text-white hover:bg-[#2a3036] disabled:opacity-60"
          >
            <Share2 className="h-4 w-4" />
            {reportLoading ? "Publishing..." : "Create shareable report"}
          </button>
        </div>

        {reportError && (
          <p role="alert" className="text-xs text-red-700">
            {reportError}
          </p>
        )}

        {emailSentNote && (
          <p className="flex items-center gap-1.5 text-xs text-[#464e56]">
            <Mail className="h-3.5 w-3.5 text-[#0f5c6e]" />
            {emailSentNote}
          </p>
        )}

        {shareUrl && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#b8e3cd] bg-[#ecf8f2] p-3 text-xs">
            <span className="font-mono text-[#145a3a] break-all">
              {shareUrl}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyUrl}
                className="inline-flex items-center gap-1 rounded border border-[#b8e3cd] bg-white px-2.5 py-1 font-medium text-[#145a3a] hover:bg-[#faf9f6]"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" /> Copy link
                  </>
                )}
              </button>
              <Link
                href={shareUrl}
                className="inline-flex items-center gap-1 rounded bg-[#145a3a] px-2.5 py-1 font-medium text-white hover:bg-[#0f462d]"
              >
                View report <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        )}
      </form>
    </section>
  );
}
