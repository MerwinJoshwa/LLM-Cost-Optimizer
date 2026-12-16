import { calculateWorkloadCost, roundUsd } from "../cost-engine";
import { getModelPricing } from "../pricing";
import type {
  PortfolioOptimizationResult,
  StrategyAggregate,
  WorkloadOptimizationResult,
} from "../../types/optimization";
import type { Provider, Workload } from "../../types/workload";
import { evaluateModelDowngrade } from "./downgrade";
import { evaluatePromptCaching } from "./prompt-caching";
import { evaluateBatchProcessing } from "./batch-processing";
import { evaluateSmartRouting } from "./smart-routing";
import { evaluateCommittedUse } from "./committed-use";

export const HIGH_SAVINGS_THRESHOLD_USD = 1000;
export const NO_SIGNIFICANT_SAVINGS_THRESHOLD_USD = 50;

export function optimizeWorkload(
  workload: Workload
): WorkloadOptimizationResult {
  const baseline = calculateWorkloadCost(workload);
  const baselinePricing = getModelPricing(workload.provider, workload.model);

  // 1. Model downgrade (task/quality aware; requires user approval to apply to pipeline)
  const downgrade = evaluateModelDowngrade(
    workload,
    baselinePricing,
    baseline.totalCost
  );

  // 2. Prompt caching (evaluated on active model after step 1)
  const caching = evaluatePromptCaching(
    workload,
    downgrade.activePricing,
    downgrade.inputCostAfterDowngrade,
    downgrade.outputCostAfterDowngrade
  );

  // 3. Batch processing (respects provider stacking prohibitions)
  const batch = evaluateBatchProcessing(
    workload,
    downgrade.activePricing,
    caching.inputCostAfterCaching,
    downgrade.outputCostAfterDowngrade,
    caching.cachingApplied
  );

  // 4. Smart routing (segment-aware pricing compared against post-batch cost)
  const routing = evaluateSmartRouting(
    workload,
    downgrade.activePricing,
    batch.totalCostAfterBatch
  );

  // 5. Meterline committed-use pricing (flat 20% on remaining eligible baseline)
  const committed = evaluateCommittedUse(workload, routing.costAfterRouting);

  const finalMonthlyCost = roundUsd(committed.finalMonthlyCost);
  const totalMonthlySavings = Math.max(
    0,
    roundUsd(baseline.totalCost - finalMonthlyCost)
  );
  const totalSavingsPct =
    baseline.totalCost > 0
      ? roundUsd((totalMonthlySavings / baseline.totalCost) * 100, 2)
      : 0;

  const assumptions = [
    ...downgrade.result.assumptions,
    ...caching.result.assumptions,
    ...batch.result.assumptions,
    ...routing.result.assumptions,
    ...committed.result.assumptions,
  ];

  const limitations = [
    ...caching.result.limitations,
    ...batch.result.limitations,
    ...routing.result.tradeOffs,
  ];

  if (downgrade.result.status === "recommended_pending_approval") {
    limitations.unshift(
      `Model downgrade to ${downgrade.result.recommendedModel} (${formatDollar(downgrade.result.potentialSavings)}/mo potential) is excluded until you explicitly approve the quality trade-off.`
    );
  }

  if (routing.result.status === "recommended_pending_approval") {
    limitations.unshift(
      `Smart routing (${formatDollar(routing.result.potentialSavings)}/mo potential) is excluded until you enable traffic routing.`
    );
  }

  return {
    workloadId: workload.id,
    workloadName: workload.name,
    provider: workload.provider,
    model: baselinePricing.model,
    baselineInputCost: baseline.inputCost,
    baselineOutputCost: baseline.outputCost,
    baselineMonthlyCost: baseline.totalCost,
    baselineAnnualCost: baseline.annualizedCost,
    finalOptimizedMonthlyCost: finalMonthlyCost,
    finalOptimizedAnnualCost: roundUsd(finalMonthlyCost * 12),
    totalMonthlySavings,
    totalAnnualSavings: roundUsd(totalMonthlySavings * 12),
    totalSavingsPercentage: totalSavingsPct,
    activeModelAfterOptimization: routing.result.applied
      ? "Multi-model smart routing"
      : downgrade.activePricing.model,
    topModelOptions: downgrade.topModelOptions,
    strategies: {
      modelDowngrade: downgrade.result,
      promptCaching: caching.result,
      batchProcessing: batch.result,
      smartRouting: routing.result,
      committedUse: committed.result,
    },
    assumptions,
    limitations,
  };
}

function formatDollar(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

export function optimizePortfolio(
  workloads: Workload[]
): PortfolioOptimizationResult {
  const results = workloads.map(optimizeWorkload);

  let baselineMonthlyCost = 0;
  let baselineInputCost = 0;
  let baselineOutputCost = 0;
  let optimizedMonthlyCost = 0;
  let totalRequestsPerMonth = 0;
  let potentialUnapprovedMonthlySavings = 0;

  const strategyTotals: Record<StrategyAggregate["id"], StrategyAggregate> = {
    model_downgrade: {
      id: "model_downgrade",
      label: "Model downgrade",
      monthlySavings: 0,
      annualSavings: 0,
      appliedWorkloadsCount: 0,
    },
    prompt_caching: {
      id: "prompt_caching",
      label: "Prompt caching",
      monthlySavings: 0,
      annualSavings: 0,
      appliedWorkloadsCount: 0,
    },
    batch_processing: {
      id: "batch_processing",
      label: "Batch processing",
      monthlySavings: 0,
      annualSavings: 0,
      appliedWorkloadsCount: 0,
    },
    smart_routing: {
      id: "smart_routing",
      label: "Smart routing",
      monthlySavings: 0,
      annualSavings: 0,
      appliedWorkloadsCount: 0,
    },
    committed_use: {
      id: "committed_use",
      label: "Meterline committed-use (20%)",
      monthlySavings: 0,
      annualSavings: 0,
      appliedWorkloadsCount: 0,
    },
  };

  const providerMap = new Map<
    Provider,
    { baselineCost: number; optimizedCost: number; workloadCount: number }
  >();
  const modelMap = new Map<
    string,
    {
      provider: Provider;
      model: string;
      baselineCost: number;
      optimizedCost: number;
      workloadCount: number;
    }
  >();

  for (let i = 0; i < workloads.length; i++) {
    const w = workloads[i];
    const r = results[i];

    baselineMonthlyCost = roundUsd(baselineMonthlyCost + r.baselineMonthlyCost);
    baselineInputCost = roundUsd(baselineInputCost + r.baselineInputCost);
    baselineOutputCost = roundUsd(baselineOutputCost + r.baselineOutputCost);
    optimizedMonthlyCost = roundUsd(
      optimizedMonthlyCost + r.finalOptimizedMonthlyCost
    );
    totalRequestsPerMonth += w.requestsPerMonth;

    if (r.strategies.modelDowngrade.status === "recommended_pending_approval") {
      potentialUnapprovedMonthlySavings = roundUsd(
        potentialUnapprovedMonthlySavings +
          r.strategies.modelDowngrade.potentialSavings
      );
    }
    if (r.strategies.smartRouting.status === "recommended_pending_approval") {
      potentialUnapprovedMonthlySavings = roundUsd(
        potentialUnapprovedMonthlySavings +
          r.strategies.smartRouting.potentialSavings
      );
    }

    const stratEntries: Array<
      [StrategyAggregate["id"], { applied: boolean; appliedSavings: number }]
    > = [
      ["model_downgrade", r.strategies.modelDowngrade],
      ["prompt_caching", r.strategies.promptCaching],
      ["batch_processing", r.strategies.batchProcessing],
      ["smart_routing", r.strategies.smartRouting],
      ["committed_use", r.strategies.committedUse],
    ];

    for (const [id, strat] of stratEntries) {
      if (strat.applied && strat.appliedSavings > 0) {
        strategyTotals[id].monthlySavings = roundUsd(
          strategyTotals[id].monthlySavings + strat.appliedSavings
        );
        strategyTotals[id].annualSavings = roundUsd(
          strategyTotals[id].monthlySavings * 12
        );
        strategyTotals[id].appliedWorkloadsCount += 1;
      }
    }

    const pEntry = providerMap.get(r.provider) ?? {
      baselineCost: 0,
      optimizedCost: 0,
      workloadCount: 0,
    };
    pEntry.baselineCost = roundUsd(pEntry.baselineCost + r.baselineMonthlyCost);
    pEntry.optimizedCost = roundUsd(
      pEntry.optimizedCost + r.finalOptimizedMonthlyCost
    );
    pEntry.workloadCount += 1;
    providerMap.set(r.provider, pEntry);

    const mKey = `${r.provider}::${r.model}`;
    const mEntry = modelMap.get(mKey) ?? {
      provider: r.provider,
      model: r.model,
      baselineCost: 0,
      optimizedCost: 0,
      workloadCount: 0,
    };
    mEntry.baselineCost = roundUsd(mEntry.baselineCost + r.baselineMonthlyCost);
    mEntry.optimizedCost = roundUsd(
      mEntry.optimizedCost + r.finalOptimizedMonthlyCost
    );
    mEntry.workloadCount += 1;
    modelMap.set(mKey, mEntry);
  }

  const totalMonthlySavings = Math.max(
    0,
    roundUsd(baselineMonthlyCost - optimizedMonthlyCost)
  );
  const totalSavingsPercentage =
    baselineMonthlyCost > 0
      ? roundUsd((totalMonthlySavings / baselineMonthlyCost) * 100, 2)
      : 0;

  let conversionState: PortfolioOptimizationResult["conversionState"] =
    "standard_savings";
  if (totalMonthlySavings > HIGH_SAVINGS_THRESHOLD_USD) {
    conversionState = "high_savings";
  } else if (totalMonthlySavings < NO_SIGNIFICANT_SAVINGS_THRESHOLD_USD) {
    conversionState = "no_significant_savings";
  }

  const assumptions = Array.from(
    new Set(results.flatMap((item) => item.assumptions))
  );
  const limitations = Array.from(
    new Set(results.flatMap((item) => item.limitations))
  );

  return {
    workloadCount: workloads.length,
    baselineMonthlyCost,
    baselineAnnualCost: roundUsd(baselineMonthlyCost * 12),
    baselineInputCost,
    baselineOutputCost,
    totalRequestsPerMonth,
    averageCostPerRequest:
      totalRequestsPerMonth > 0
        ? roundUsd(baselineMonthlyCost / totalRequestsPerMonth, 8)
        : 0,
    optimizedMonthlyCost,
    optimizedAnnualCost: roundUsd(optimizedMonthlyCost * 12),
    totalMonthlySavings,
    totalAnnualSavings: roundUsd(totalMonthlySavings * 12),
    totalSavingsPercentage,
    potentialUnapprovedMonthlySavings,
    strategyBreakdown: Object.values(strategyTotals),
    byProvider: Array.from(providerMap.entries()).map(([provider, v]) => ({
      provider,
      baselineCost: v.baselineCost,
      optimizedCost: v.optimizedCost,
      savings: roundUsd(v.baselineCost - v.optimizedCost),
      workloadCount: v.workloadCount,
    })),
    byModel: Array.from(modelMap.values()).map((v) => ({
      ...v,
      savings: roundUsd(v.baselineCost - v.optimizedCost),
    })),
    workloads: results,
    conversionState,
    assumptions,
    limitations,
  };
}
