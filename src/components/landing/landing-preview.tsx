"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { optimizeWorkload } from "../../lib/optimization/engine";
import { formatUsd } from "../../lib/format";
import type { Workload } from "../../types/workload";

export default function LandingPreview() {
  const [monthlyInputMillions, setMonthlyInputMillions] = useState(40);
  const [cachingOn, setCachingOn] = useState(true);
  const [routingOn, setRoutingOn] = useState(true);

  const previewWorkload: Workload = useMemo(
    () => ({
      id: "landing-preview",
      name: "Illustrative Sample: Customer Support AI",
      provider: "OpenAI",
      model: "gpt-4.1",
      monthlyInputTokens: monthlyInputMillions * 1_000_000,
      monthlyOutputTokens: Math.round(monthlyInputMillions * 0.25) * 1_000_000,
      requestsPerMonth: monthlyInputMillions * 500,
      cachingEligible: cachingOn,
      batchEligible: false,
      cacheableInputShare: 0.7,
      cacheHitRate: 0.85,
      routingEnabled: routingOn,
      downgradeApproved: false,
      committedUseEligible: true,
    }),
    [monthlyInputMillions, cachingOn, routingOn]
  );

  const result = useMemo(
    () => optimizeWorkload(previewWorkload),
    [previewWorkload]
  );

  return (
    <div className="rounded-lg border border-[#cfcbc0] bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e4e1d8] pb-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0f5c6e]">
            Live Deterministic Preview (Example Workload)
          </p>
          <p className="text-sm font-semibold text-[#14171a]">
            OpenAI GPT-4.1 · Customer Support Triage
          </p>
        </div>
        <span className="rounded bg-[#f3f1ec] px-2 py-0.5 text-[11px] font-medium text-[#464e56]">
          Sample demo input
        </span>
      </div>

      <div className="mt-4 space-y-3">
        <label className="block text-xs text-[#464e56]">
          Monthly input volume:{" "}
          <strong className="tabular-nums text-[#14171a]">
            {monthlyInputMillions}M input /{" "}
            {Math.round(monthlyInputMillions * 0.25)}M output tokens
          </strong>
          <input
            type="range"
            min="5"
            max="120"
            step="5"
            value={monthlyInputMillions}
            onChange={(e) => setMonthlyInputMillions(Number(e.target.value))}
            className="mt-1.5 w-full accent-[#0f5c6e]"
          />
        </label>

        <div className="flex flex-wrap gap-4 text-xs text-[#14171a]">
          <label className="flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={cachingOn}
              onChange={(e) => setCachingOn(e.target.checked)}
              className="accent-[#0f5c6e]"
            />
            Prompt caching (70% prefix, 85% hit)
          </label>
          <label className="flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={routingOn}
              onChange={(e) => setRoutingOn(e.target.checked)}
              className="accent-[#0f5c6e]"
            />
            Smart routing (50% nano / 35% mini / 15% 4.1)
          </label>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3 border-t border-[#e4e1d8] pt-4 tabular-nums">
        <div>
          <p className="text-[11px] text-[#656e78]">Baseline / mo</p>
          <p className="text-base font-semibold text-[#14171a]">
            {formatUsd(result.baselineMonthlyCost)}
          </p>
        </div>
        <div>
          <p className="text-[11px] text-[#656e78]">Optimized / mo</p>
          <p className="text-base font-semibold text-[#0f5c6e]">
            {formatUsd(result.finalOptimizedMonthlyCost)}
          </p>
        </div>
        <div>
          <p className="text-[11px] text-[#145a3a]">Monthly Savings</p>
          <p className="text-base font-semibold text-[#145a3a]">
            -{formatUsd(result.totalMonthlySavings)} (
            {result.totalSavingsPercentage.toFixed(0)}%)
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-[#f3f1ec] pt-3 text-xs">
        <span className="text-[#656e78]">
          Computed by Meterline&apos;s TypeScript engine
        </span>
        <Link
          href="/analyze"
          className="font-semibold text-[#0f5c6e] hover:underline"
        >
          Run with your own workloads →
        </Link>
      </div>
    </div>
  );
}
