import { roundUsd } from "../cost-engine";
import type { CachingStrategyResult } from "../../types/optimization";
import type { ModelPricing } from "../../types/pricing";
import type { Workload } from "../../types/workload";

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function evaluatePromptCaching(
  workload: Workload,
  activePricing: ModelPricing,
  currentInputCost: number,
  currentOutputCost: number
): {
  result: CachingStrategyResult;
  inputCostAfterCaching: number;
  totalCostAfterCaching: number;
  cachingApplied: boolean;
} {
  const costBeforeStrategy = roundUsd(currentInputCost + currentOutputCost);
  const cacheSpec = activePricing.cachePricing;

  const avgInputTokensPerRequest =
    workload.monthlyInputTokens / workload.requestsPerMonth;
  const cacheableInputShare = clamp(workload.cacheableInputShare ?? 0.65, 0, 1);
  const cacheHitRate = clamp(workload.cacheHitRate ?? 0.8, 0, 1);
  const estimatedPrefixTokens = roundUsd(
    avgInputTokensPerRequest * cacheableInputShare,
    1
  );

  if (!workload.cachingEligible) {
    return {
      result: {
        id: "prompt_caching",
        title: "Prompt caching",
        status: "not_applicable",
        applied: false,
        eligible: false,
        providerMinTokens: cacheSpec?.minTokens ?? null,
        estimatedPrefixTokensPerRequest: estimatedPrefixTokens,
        cacheableInputShare,
        cacheHitRate,
        uncachedInputTokens: workload.monthlyInputTokens,
        cacheWriteTokens: 0,
        cacheReadTokens: 0,
        costBeforeStrategy,
        costAfterStrategy: costBeforeStrategy,
        appliedSavings: 0,
        savingsPercentage: 0,
        assumptions: ["Workload marked as not eligible for prompt caching."],
        limitations: [
          "Enable caching eligibility if requests share a stable system prompt, tool schema, or document prefix.",
        ],
      },
      inputCostAfterCaching: currentInputCost,
      totalCostAfterCaching: costBeforeStrategy,
      cachingApplied: false,
    };
  }

  if (
    !cacheSpec ||
    !cacheSpec.supported ||
    cacheSpec.readPricePerMillion === null
  ) {
    return {
      result: {
        id: "prompt_caching",
        title: "Prompt caching",
        status: "not_applicable",
        applied: false,
        eligible: false,
        providerMinTokens: cacheSpec?.minTokens ?? null,
        estimatedPrefixTokensPerRequest: estimatedPrefixTokens,
        cacheableInputShare,
        cacheHitRate,
        uncachedInputTokens: workload.monthlyInputTokens,
        cacheWriteTokens: 0,
        cacheReadTokens: 0,
        costBeforeStrategy,
        costAfterStrategy: costBeforeStrategy,
        appliedSavings: 0,
        savingsPercentage: 0,
        assumptions: [],
        limitations: [
          `Prompt caching pricing is unavailable or unsupported for ${activePricing.provider} ${activePricing.model}.`,
        ],
      },
      inputCostAfterCaching: currentInputCost,
      totalCostAfterCaching: costBeforeStrategy,
      cachingApplied: false,
    };
  }

  if (estimatedPrefixTokens < cacheSpec.minTokens) {
    return {
      result: {
        id: "prompt_caching",
        title: "Prompt caching",
        status: "not_applicable",
        applied: false,
        eligible: false,
        providerMinTokens: cacheSpec.minTokens,
        estimatedPrefixTokensPerRequest: estimatedPrefixTokens,
        cacheableInputShare,
        cacheHitRate,
        uncachedInputTokens: workload.monthlyInputTokens,
        cacheWriteTokens: 0,
        cacheReadTokens: 0,
        costBeforeStrategy,
        costAfterStrategy: costBeforeStrategy,
        appliedSavings: 0,
        savingsPercentage: 0,
        assumptions: [
          `Estimated shared prefix is ${estimatedPrefixTokens.toLocaleString()} tokens/request (${Math.round(cacheableInputShare * 100)}% of ${Math.round(avgInputTokensPerRequest).toLocaleString()} avg input tokens/request).`,
        ],
        limitations: [
          `${activePricing.provider} requires at least ${cacheSpec.minTokens.toLocaleString()} tokens in the static prefix before prompt caching activates.`,
        ],
      },
      inputCostAfterCaching: currentInputCost,
      totalCostAfterCaching: costBeforeStrategy,
      cachingApplied: false,
    };
  }

  const uncachedInputTokens = Math.round(
    workload.monthlyInputTokens * (1 - cacheableInputShare)
  );
  const cacheableTokens = workload.monthlyInputTokens - uncachedInputTokens;
  const cacheReadTokens = Math.round(cacheableTokens * cacheHitRate);
  const cacheWriteTokens = cacheableTokens - cacheReadTokens;

  const writePricePerMillion =
    cacheSpec.writePricePerMillion ?? activePricing.inputPricePerMillion;

  const uncachedCost =
    (uncachedInputTokens / 1_000_000) * activePricing.inputPricePerMillion;
  const cacheWriteCost =
    (cacheWriteTokens / 1_000_000) * writePricePerMillion;
  const cacheReadCost =
    (cacheReadTokens / 1_000_000) * cacheSpec.readPricePerMillion;

  const newInputCost = roundUsd(uncachedCost + cacheWriteCost + cacheReadCost);
  const appliedSavings = Math.max(
    0,
    roundUsd(currentInputCost - newInputCost)
  );
  const costAfterStrategy = roundUsd(
    costBeforeStrategy - appliedSavings
  );
  const effectiveInputCost =
    appliedSavings > 0 ? newInputCost : currentInputCost;
  const savingsPct =
    costBeforeStrategy > 0
      ? roundUsd((appliedSavings / costBeforeStrategy) * 100, 2)
      : 0;

  return {
    result: {
      id: "prompt_caching",
      title: "Prompt caching",
      status: appliedSavings > 0 ? "applied" : "not_applicable",
      applied: appliedSavings > 0,
      eligible: true,
      providerMinTokens: cacheSpec.minTokens,
      estimatedPrefixTokensPerRequest: estimatedPrefixTokens,
      cacheableInputShare,
      cacheHitRate,
      uncachedInputTokens,
      cacheWriteTokens,
      cacheReadTokens,
      costBeforeStrategy,
      costAfterStrategy,
      appliedSavings,
      savingsPercentage: savingsPct,
      assumptions: [
        `Cacheable prefix share: ${Math.round(cacheableInputShare * 100)}% (${estimatedPrefixTokens.toLocaleString()} avg prefix tokens/request >= ${cacheSpec.minTokens.toLocaleString()} token minimum).`,
        `Expected cache hit rate: ${Math.round(cacheHitRate * 100)}%.`,
        `Cache write rate: $${writePricePerMillion}/M; cache read rate: $${cacheSpec.readPricePerMillion}/M (${cacheSpec.ttlLabel}).`,
        `Uncached input tokens (${uncachedInputTokens.toLocaleString()}) remain billed at $${activePricing.inputPricePerMillion}/M.`,
      ],
      limitations: [
        cacheSpec.notes,
        "Cache hit rates drop if prompt prefixes mutate frequently or if traffic gaps exceed the provider's cache TTL.",
      ],
    },
    inputCostAfterCaching: effectiveInputCost,
    totalCostAfterCaching: costAfterStrategy,
    cachingApplied: appliedSavings > 0,
  };
}
