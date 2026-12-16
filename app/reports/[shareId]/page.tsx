import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { getPublicReportByShareId } from "../../../src/lib/database/repositories";
import { isDatabaseConfigured } from "../../../src/lib/database/client";
import { formatExactNumber, formatUsd } from "../../../src/lib/format";
import { StrategyWaterfallChart } from "../../../src/components/charts/cost-charts";
import PrintReportButton from "../../../src/components/reports/print-report-button";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ shareId: string }>;
}): Promise<Metadata> {
  const { shareId } = await params;

  if (isDatabaseConfigured()) {
    const record = await getPublicReportByShareId(shareId).catch(() => null);
    if (record) {
      const opt = record.payload.optimization;
      const title = `${record.payload.title} — Saves $${opt.totalMonthlySavings.toFixed(2)}/mo`;
      const description = `Deterministic LLM FinOps report: $${opt.baselineMonthlyCost.toFixed(2)}/mo baseline reduced to $${opt.optimizedMonthlyCost.toFixed(2)}/mo (${opt.totalSavingsPercentage.toFixed(1)}% savings).`;
      return {
        title,
        description,
        openGraph: {
          title,
          description,
          type: "article",
        },
        twitter: {
          card: "summary_large_image",
          title,
          description,
        },
      };
    }
  }

  return {
    title: "Meterline Optimization Report",
    description: "Deterministic, PII-safe LLM cost optimization report.",
    twitter: {
      card: "summary_large_image",
      title: "Meterline Optimization Report",
      description: "Deterministic, PII-safe LLM cost optimization report.",
    },
  };
}

async function ReportContent({
  params,
}: {
  params: Promise<{ shareId: string }>;
}) {
  const { shareId } = await params;

  if (!isDatabaseConfigured()) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="rounded-lg border border-[#e4e1d8] bg-white p-8 space-y-3">
          <h1 className="text-xl font-semibold text-[#14171a]">
            Database persistence not configured
          </h1>
          <p className="text-sm text-[#464e56]">
            Public shareable reports require Neon PostgreSQL (`DATABASE_URL`).
          </p>
          <Link
            href="/analyze"
            className="inline-block rounded-md bg-[#0f5c6e] px-4 py-2 text-sm font-medium text-white"
          >
            Back to Analyzer
          </Link>
        </div>
      </main>
    );
  }

  const record = await getPublicReportByShareId(shareId);
  if (!record) {
    notFound();
  }

  const { payload } = record;
  const opt = payload.optimization;

  return (
    <main className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#e4e1d8] pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0f5c6e]">
            Meterline Public Optimization Report
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-[#14171a]">
            {payload.title}
          </h1>
          <p className="mt-1 text-xs text-[#656e78]">
            Generated {new Date(payload.generatedAt).toUTCString()}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <PrintReportButton />
          <Link
            href="/analyze"
            className="no-print rounded-md bg-[#0f5c6e] px-4 py-2 text-xs font-medium text-white hover:bg-[#0b4755]"
          >
            Run your own analysis
          </Link>
        </div>
      </div>

      <div className="flex items-start gap-2.5 rounded-md border border-[#b8e3cd] bg-[#ecf8f2] p-3.5 text-xs text-[#145a3a]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{payload.privacyNotice}</span>
      </div>

      {/* Executive Metrics */}
      <section className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-lg border border-[#e4e1d8] bg-white p-4">
          <p className="text-xs text-[#656e78]">Baseline Monthly Spend</p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-[#14171a]">
            {formatUsd(opt.baselineMonthlyCost)}
          </p>
        </div>
        <div className="rounded-lg border border-[#e4e1d8] bg-white p-4">
          <p className="text-xs text-[#656e78]">Projected Optimized</p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-[#0f5c6e]">
            {formatUsd(opt.optimizedMonthlyCost)}
          </p>
        </div>
        <div className="rounded-lg border border-[#b8e3cd] bg-[#ecf8f2] p-4">
          <p className="text-xs text-[#145a3a]">Monthly Savings</p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-[#145a3a]">
            {formatUsd(opt.totalMonthlySavings)} (
            {opt.totalSavingsPercentage.toFixed(1)}%)
          </p>
        </div>
        <div className="rounded-lg border border-[#e4e1d8] bg-white p-4">
          <p className="text-xs text-[#656e78]">Annualized Savings</p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-[#14171a]">
            {formatUsd(opt.totalAnnualSavings)}
          </p>
        </div>
      </section>

      <StrategyWaterfallChart
        optimization={{
          ...opt,
          workloads: opt.workloads.map((w) => ({
            ...w,
            workloadId: `public-${w.workloadIndex}`,
          })),
        }}
      />

      {/* Workload Summary */}
      <section className="rounded-lg border border-[#e4e1d8] bg-white p-5 space-y-3">
        <h2 className="text-base font-semibold text-[#14171a]">
          Workload Summary ({payload.workloads.length})
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#e4e1d8] text-[#656e78]">
                <th className="py-2 pr-3 font-medium">Workload</th>
                <th className="py-2 px-3 font-medium">Provider / Model</th>
                <th className="py-2 px-3 font-medium text-right">
                  Input Tokens
                </th>
                <th className="py-2 px-3 font-medium text-right">
                  Output Tokens
                </th>
                <th className="py-2 pl-3 font-medium text-right">
                  Requests / Mo
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f3f1ec] tabular-nums">
              {payload.workloads.map((w, idx) => (
                <tr key={idx}>
                  <td className="py-2.5 pr-3 font-medium text-[#14171a]">
                    {w.label}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-[#464e56]">
                    {w.provider} · {w.model}
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    {formatExactNumber(w.monthlyInputTokens)}
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    {formatExactNumber(w.monthlyOutputTokens)}
                  </td>
                  <td className="py-2.5 pl-3 text-right">
                    {formatExactNumber(w.requestsPerMonth)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Assumptions & Pricing References */}
      <section className="grid gap-6 md:grid-cols-2">
        <div className="rounded-lg border border-[#e4e1d8] bg-white p-5 space-y-2">
          <h2 className="text-sm font-semibold text-[#14171a]">
            Calculation Assumptions
          </h2>
          <ul className="list-disc pl-4 space-y-1 text-xs text-[#464e56]">
            {opt.assumptions.map((a, idx) => (
              <li key={idx}>{a}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-lg border border-[#e4e1d8] bg-white p-5 space-y-2">
          <h2 className="text-sm font-semibold text-[#14171a]">
            Verified Pricing References
          </h2>
          <ul className="space-y-2 text-xs text-[#464e56]">
            {payload.pricingReferences.map((ref) => (
              <li
                key={`${ref.provider}-${ref.model}`}
                className="flex items-center justify-between gap-2 border-b border-[#f3f1ec] pb-1.5"
              >
                <span className="font-mono text-[#14171a]">
                  {ref.provider} / {ref.model}
                </span>
                <span className="tabular-nums">
                  ${ref.inputPricePerMillion}/M in · $
                  {ref.outputPricePerMillion}/M out (verified{" "}
                  {ref.lastVerifiedDate})
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}

export default function PublicReportPage({
  params,
}: {
  params: Promise<{ shareId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-5xl px-4 py-12 text-sm text-[#656e78]">
          Loading optimization report...
        </main>
      }
    >
      <ReportContent params={params} />
    </Suspense>
  );
}
