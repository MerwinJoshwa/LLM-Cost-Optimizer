"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import type { Workload } from "../../types/workload";
import { optimizePortfolio } from "../../lib/optimization/engine";
import {
  SAMPLE_PRESET_WORKLOADS,
  loadStoredWorkloads,
  saveStoredWorkloads,
} from "../../lib/workloads-storage";
import { formatUsd, formatUsdPerRequest } from "../../lib/format";
import {
  HorizontalBreakdownChart,
  StrategyWaterfallChart,
} from "../charts/cost-charts";

export default function CostAnalysisDashboard() {
  const [workloads, setWorkloads] = useState<Workload[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      setWorkloads(loadStoredWorkloads());
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  const optimization = useMemo(() => {
    if (workloads.length === 0) return null;
    try {
      return optimizePortfolio(workloads);
    } catch {
      return null;
    }
  }, [workloads]);

  function loadDemoWorkloads() {
    const sample = SAMPLE_PRESET_WORKLOADS.map((w) => ({
      ...w,
      id: crypto.randomUUID(),
    }));
    setWorkloads(sample);
    saveStoredWorkloads(sample);
  }

  if (!loaded) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <p className="text-sm text-[#656e78]">Loading cost dashboard...</p>
      </main>
    );
  }

  if (!optimization || workloads.length === 0) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="rounded-lg border border-[#e4e1d8] bg-white p-8 text-center space-y-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0f5c6e]">
            Cost Analysis Dashboard
          </p>
          <h1 className="text-2xl font-semibold text-[#14171a]">
            No workloads registered yet
          </h1>
          <p className="mx-auto max-w-md text-sm text-[#464e56]">
            Meterline never displays fabricated metrics. Add your own workloads
            in the Analyzer or load clearly labeled example workloads to explore
            the charts.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href="/analyze"
              className="inline-flex items-center gap-2 rounded-md bg-[#0f5c6e] px-4 py-2 text-sm font-medium text-white hover:bg-[#0b4755]"
            >
              Add workloads in Analyzer
              <ArrowRight className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={loadDemoWorkloads}
              className="rounded-md border border-[#cfcbc0] bg-white px-4 py-2 text-sm font-medium text-[#14171a] hover:bg-[#f3f1ec]"
            >
              Load example workloads (demo data)
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#e4e1d8] pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0f5c6e]">
            FinOps Executive & Engineering View
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#14171a] sm:text-3xl">
            Cost Analysis Dashboard
          </h1>
          <p className="mt-1 text-sm text-[#464e56]">
            Every metric below is calculated directly from your{" "}
            {optimization.workloadCount} registered workload
            {optimization.workloadCount === 1 ? "" : "s"}.
          </p>
        </div>

        <Link
          href="/analyze"
          className="rounded-md bg-[#0f5c6e] px-4 py-2 text-sm font-medium text-white hover:bg-[#0b4755]"
        >
          Edit workloads & strategies
        </Link>
      </div>

      {/* Primary KPI Grid */}
      <section
        aria-label="Key spend metrics"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="rounded-lg border border-[#e4e1d8] bg-white p-4">
          <p className="text-xs text-[#656e78]">Monthly Baseline Spend</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-[#14171a]">
            {formatUsd(optimization.baselineMonthlyCost)}
          </p>
          <p className="mt-1 text-xs tabular-nums text-[#656e78]">
            Annualized: {formatUsd(optimization.baselineAnnualCost)}
          </p>
        </div>

        <div className="rounded-lg border border-[#e4e1d8] bg-white p-4">
          <p className="text-xs text-[#656e78]">Optimized Monthly Spend</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-[#0f5c6e]">
            {formatUsd(optimization.optimizedMonthlyCost)}
          </p>
          <p className="mt-1 text-xs tabular-nums text-[#145a3a]">
            Saves {formatUsd(optimization.totalMonthlySavings)}/mo (
            {optimization.totalSavingsPercentage.toFixed(1)}%)
          </p>
        </div>

        <div className="rounded-lg border border-[#e4e1d8] bg-white p-4">
          <p className="text-xs text-[#656e78]">Input vs. Output Spend</p>
          <p className="mt-1.5 text-lg font-semibold tabular-nums text-[#14171a]">
            {formatUsd(optimization.baselineInputCost)} in /{" "}
            {formatUsd(optimization.baselineOutputCost)} out
          </p>
          <p className="mt-1 text-xs text-[#656e78]">
            Baseline token cost distribution
          </p>
        </div>

        <div className="rounded-lg border border-[#e4e1d8] bg-white p-4">
          <p className="text-xs text-[#656e78]">Workloads & Unit Cost</p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums text-[#14171a]">
            {optimization.workloadCount}{" "}
            <span className="text-sm font-normal text-[#656e78]">
              workload{optimization.workloadCount === 1 ? "" : "s"}
            </span>
          </p>
          <p className="mt-1 text-xs tabular-nums text-[#656e78]">
            Avg/request:{" "}
            {formatUsdPerRequest(optimization.averageCostPerRequest)}
          </p>
        </div>
      </section>

      {/* Charts */}
      <section className="grid gap-6 lg:grid-cols-2">
        <StrategyWaterfallChart optimization={optimization} />

        <HorizontalBreakdownChart
          title="Cost by Provider (Baseline vs. Optimized)"
          subtitle="Dark bar = baseline monthly spend · Green bar = optimized spend"
          items={optimization.byProvider.map((p) => ({
            label: p.provider,
            sublabel: `${p.workloadCount} workload${p.workloadCount === 1 ? "" : "s"}`,
            baseline: p.baselineCost,
            optimized: p.optimizedCost,
          }))}
        />

        <HorizontalBreakdownChart
          title="Cost by Model (Baseline vs. Optimized)"
          items={optimization.byModel.map((m) => ({
            label: m.model,
            sublabel: m.provider,
            baseline: m.baselineCost,
            optimized: m.optimizedCost,
          }))}
        />

        <HorizontalBreakdownChart
          title="Cost by Workload (Baseline vs. Optimized)"
          items={optimization.workloads.map((w) => ({
            label: w.workloadName,
            sublabel: w.model,
            baseline: w.baselineMonthlyCost,
            optimized: w.finalOptimizedMonthlyCost,
          }))}
        />
      </section>

      {/* Detailed Comparison Table */}
      <section className="rounded-lg border border-[#e4e1d8] bg-white p-5">
        <h2 className="mb-4 text-base font-semibold text-[#14171a]">
          Workload Financial Summary
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#e4e1d8] text-xs text-[#656e78]">
                <th className="py-2 pr-3 font-medium">Workload</th>
                <th className="py-2 px-3 font-medium">Model</th>
                <th className="py-2 px-3 font-medium text-right">
                  Input Spend
                </th>
                <th className="py-2 px-3 font-medium text-right">
                  Output Spend
                </th>
                <th className="py-2 px-3 font-medium text-right">
                  Baseline / Mo
                </th>
                <th className="py-2 px-3 font-medium text-right">
                  Optimized / Mo
                </th>
                <th className="py-2 pl-3 font-medium text-right">Savings</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f3f1ec] tabular-nums">
              {optimization.workloads.map((w) => (
                <tr key={w.workloadId}>
                  <td className="py-2.5 pr-3 font-medium text-[#14171a]">
                    {w.workloadName}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-xs text-[#464e56]">
                    {w.provider} · {w.model}
                  </td>
                  <td className="py-2.5 px-3 text-right text-[#464e56]">
                    {formatUsd(w.baselineInputCost)}
                  </td>
                  <td className="py-2.5 px-3 text-right text-[#464e56]">
                    {formatUsd(w.baselineOutputCost)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-medium text-[#14171a]">
                    {formatUsd(w.baselineMonthlyCost)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-medium text-[#0f5c6e]">
                    {formatUsd(w.finalOptimizedMonthlyCost)}
                  </td>
                  <td className="py-2.5 pl-3 text-right font-semibold text-[#145a3a]">
                    -{formatUsd(w.totalMonthlySavings)} (
                    {w.totalSavingsPercentage.toFixed(1)}%)
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
