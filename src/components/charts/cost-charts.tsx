import type { PortfolioOptimizationResult } from "../../types/optimization";
import { formatUsd } from "../../lib/format";

export function StrategyWaterfallChart({
  optimization,
}: {
  optimization: PortfolioOptimizationResult;
}) {
  const baseline = optimization.baselineMonthlyCost;
  const maxVal = Math.max(baseline, 1);

  const strategySteps = optimization.strategyBreakdown.reduce<
    Array<{
      label: string;
      delta: number;
      remaining: number;
      tone: "baseline" | "savings" | "neutral" | "final";
    }>
  >((acc, s) => {
    const prev = acc.length > 0 ? acc[acc.length - 1].remaining : baseline;
    const nextRemaining = Math.max(0, prev - s.monthlySavings);
    acc.push({
      label: s.label,
      delta: -s.monthlySavings,
      remaining: nextRemaining,
      tone: s.monthlySavings > 0 ? "savings" : "neutral",
    });
    return acc;
  }, []);

  const steps = [
    {
      label: "Baseline spend",
      delta: 0,
      remaining: baseline,
      tone: "baseline" as const,
    },
    ...strategySteps,
    {
      label: "Projected optimized",
      delta: 0,
      remaining: optimization.optimizedMonthlyCost,
      tone: "final" as const,
    },
  ];

  return (
    <div
      className="rounded-lg border border-[#e4e1d8] bg-white p-5"
      role="region"
      aria-label="Optimization waterfall chart"
    >
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[#14171a]">
            Monthly Cost Waterfall
          </h3>
          <p className="text-xs text-[#656e78]">
            Sequential effect of each approved strategy with zero double-counting
          </p>
        </div>
        <span className="tabular-nums text-xs font-medium text-[#145a3a]">
          -{optimization.totalSavingsPercentage.toFixed(1)}% total reduction
        </span>
      </div>

      <div className="space-y-3">
        {steps.map((step) => {
          const widthPct = Math.max(
            2,
            Math.round((step.remaining / maxVal) * 100)
          );
          const barColor =
            step.tone === "baseline"
              ? "bg-[#464e56]"
              : step.tone === "final"
                ? "bg-[#145a3a]"
                : step.tone === "savings"
                  ? "bg-[#0f5c6e]"
                  : "bg-[#d5d2ca]";

          return (
            <div key={step.label} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#14171a]">{step.label}</span>
                <div className="flex items-center gap-3 tabular-nums">
                  {step.delta < 0 && (
                    <span className="font-medium text-[#145a3a]">
                      {formatUsd(step.delta)}/mo
                    </span>
                  )}
                  <span className="font-semibold text-[#14171a]">
                    {formatUsd(step.remaining)}/mo
                  </span>
                </div>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-sm bg-[#f3f1ec]">
                <div
                  className={`h-full rounded-sm transition-all duration-300 ${barColor}`}
                  style={{ width: `${widthPct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function HorizontalBreakdownChart({
  title,
  subtitle,
  items,
}: {
  title: string;
  subtitle?: string;
  items: Array<{
    label: string;
    sublabel?: string;
    baseline: number;
    optimized?: number;
  }>;
}) {
  const maxVal = Math.max(...items.map((item) => item.baseline), 1);

  return (
    <div className="rounded-lg border border-[#e4e1d8] bg-white p-5">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-[#14171a]">{title}</h3>
        {subtitle && <p className="text-xs text-[#656e78]">{subtitle}</p>}
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-[#656e78]">No cost data available yet.</p>
      ) : (
        <div className="space-y-3.5">
          {items.map((item) => {
            const basePct = Math.max(
              2,
              Math.round((item.baseline / maxVal) * 100)
            );
            const optPct =
              item.optimized !== undefined
                ? Math.max(2, Math.round((item.optimized / maxVal) * 100))
                : null;

            return (
              <div key={`${item.label}-${item.sublabel ?? ""}`} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <span className="font-medium text-[#14171a]">
                      {item.label}
                    </span>
                    {item.sublabel && (
                      <span className="ml-2 text-[#656e78]">
                        {item.sublabel}
                      </span>
                    )}
                  </div>
                  <div className="shrink-0 tabular-nums text-right">
                    <span className="font-semibold text-[#14171a]">
                      {formatUsd(item.baseline)}
                    </span>
                    {item.optimized !== undefined && (
                      <span className="ml-2 text-[#145a3a]">
                        → {formatUsd(item.optimized)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="h-2 w-full rounded-sm bg-[#f3f1ec]">
                    <div
                      className="h-full rounded-sm bg-[#464e56]"
                      style={{ width: `${basePct}%` }}
                      title={`Baseline: ${formatUsd(item.baseline)}`}
                    />
                  </div>
                  {optPct !== null && (
                    <div className="h-2 w-full rounded-sm bg-[#f3f1ec]">
                      <div
                        className="h-full rounded-sm bg-[#145a3a]"
                        style={{ width: `${optPct}%` }}
                        title={`Optimized: ${formatUsd(item.optimized ?? 0)}`}
                      />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
