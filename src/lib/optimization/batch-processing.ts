import { roundUsd } from "../cost-engine";
import type { BatchStrategyResult } from "../../types/optimization";
import type { ModelPricing } from "../../types/pricing";
import type { Workload } from "../../types/workload";

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function evaluateBatchProcessing(
  workload: Workload,
  activePricing: ModelPricing,
  currentInputCost: number,
  currentOutputCost: number,
  cachingApplied: boolean
): {
  result: BatchStrategyResult;
  inputCostAfterBatch: number;
  outputCostAfterBatch: number;
  totalCostAfterBatch: number;
} {
  const costBeforeStrategy = roundUsd(currentInputCost + currentOutputCost);
  const batchSpec = activePricing.batchPricing;
  const batchShare = clamp(
    workload.batchEligibleShare ??
      (workload.latencyTolerance === "realtime" ? 0 : 1.0),
    0,
    1
  );

  if (!workload.batchEligible || batchShare <= 0) {
    return {
      result: {
        id: "batch_processing",
        title: "Batch processing",
        status: "not_applicable",
        applied: false,
        eligible: false,
        stacksWithCaching: batchSpec?.stacksWithCaching ?? false,
        batchEligibleShare: 0,
        costBeforeStrategy,
        costAfterStrategy: costBeforeStrategy,
        appliedSavings: 0,
        savingsPercentage: 0,
        turnaroundWindow: batchSpec?.turnaroundWindow ?? null,
        assumptions: [
          workload.latencyTolerance === "realtime"
            ? "Workload requires real-time latency; batch processing is disabled."
            : "Workload marked as not eligible for asynchronous batch execution.",
        ],
        limitations: [
          "Batch APIs trade real-time streaming for up to 24-hour asynchronous turnaround.",
        ],
      },
      inputCostAfterBatch: currentInputCost,
      outputCostAfterBatch: currentOutputCost,
      totalCostAfterBatch: costBeforeStrategy,
    };
  }

  if (
    !batchSpec ||
    !batchSpec.supported ||
    batchSpec.inputPricePerMillion === null ||
    batchSpec.outputPricePerMillion === null
  ) {
    return {
      result: {
        id: "batch_processing",
        title: "Batch processing",
        status: "not_applicable",
        applied: false,
        eligible: false,
        stacksWithCaching: false,
        batchEligibleShare: batchShare,
        costBeforeStrategy,
        costAfterStrategy: costBeforeStrategy,
        appliedSavings: 0,
        savingsPercentage: 0,
        turnaroundWindow: null,
        assumptions: [],
        limitations: [
          `Batch pricing is unavailable or unsupported for ${activePricing.provider} ${activePricing.model}.`,
        ],
      },
      inputCostAfterBatch: currentInputCost,
      outputCostAfterBatch: currentOutputCost,
      totalCostAfterBatch: costBeforeStrategy,
    };
  }

  // Case 1: Caching was NOT applied, OR provider allows stacking Batch + Caching (Anthropic, Google).
  if (!cachingApplied || batchSpec.stacksWithCaching) {
    const discountedInput = roundUsd(
      currentInputCost * (1 - batchShare) +
        currentInputCost * batchShare * (1 - batchSpec.discountFraction)
    );
    const discountedOutput = roundUsd(
      currentOutputCost * (1 - batchShare) +
        currentOutputCost * batchShare * (1 - batchSpec.discountFraction)
    );
    const totalAfter = roundUsd(discountedInput + discountedOutput);
    const appliedSavings = Math.max(0, roundUsd(costBeforeStrategy - totalAfter));
    const savingsPct =
      costBeforeStrategy > 0
        ? roundUsd((appliedSavings / costBeforeStrategy) * 100, 2)
        : 0;

    return {
      result: {
        id: "batch_processing",
        title: "Batch processing",
        status: appliedSavings > 0 ? "applied" : "not_applicable",
        applied: appliedSavings > 0,
        eligible: true,
        stacksWithCaching: batchSpec.stacksWithCaching,
        batchEligibleShare: batchShare,
        costBeforeStrategy,
        costAfterStrategy: totalAfter,
        appliedSavings,
        savingsPercentage: savingsPct,
        turnaroundWindow: batchSpec.turnaroundWindow,
        assumptions: [
          `${Math.round(batchShare * 100)}% of workload volume is eligible for asynchronous batch execution (${Math.round(batchSpec.discountFraction * 100)}% discount).`,
          cachingApplied && batchSpec.stacksWithCaching
            ? `${activePricing.provider} allows stacking Batch API discounts with prompt caching without double-counting.`
            : `Batch rates applied: $${batchSpec.inputPricePerMillion}/M input, $${batchSpec.outputPricePerMillion}/M output.`,
        ],
        limitations: [
          batchSpec.notes,
          `Turnaround SLA: ${batchSpec.turnaroundWindow}. Real-time user-facing requests must remain in the non-batch share.`,
        ],
      },
      inputCostAfterBatch: discountedInput,
      outputCostAfterBatch: discountedOutput,
      totalCostAfterBatch: totalAfter,
    };
  }

  // Case 2: Caching WAS applied AND provider prohibits stacking Batch + Caching (OpenAI).
  // Compare pure Batch cost on `batchShare` against current post-cache cost on `batchShare`
  // so we never stack or double-count prohibited discounts.
  const pureBatchInputOnShare =
    ((workload.monthlyInputTokens * batchShare) / 1_000_000) *
    batchSpec.inputPricePerMillion;
  const pureBatchOutputOnShare =
    ((workload.monthlyOutputTokens * batchShare) / 1_000_000) *
    batchSpec.outputPricePerMillion;
  const pureBatchCostOnShare = roundUsd(
    pureBatchInputOnShare + pureBatchOutputOnShare
  );

  const currentCostOnShare = roundUsd(costBeforeStrategy * batchShare);
  const netIncrementalSavings = roundUsd(
    currentCostOnShare - pureBatchCostOnShare
  );

  if (netIncrementalSavings <= 0) {
    return {
      result: {
        id: "batch_processing",
        title: "Batch processing",
        status: "skipped_conflict",
        applied: false,
        eligible: true,
        stacksWithCaching: false,
        batchEligibleShare: batchShare,
        costBeforeStrategy,
        costAfterStrategy: costBeforeStrategy,
        appliedSavings: 0,
        savingsPercentage: 0,
        turnaroundWindow: batchSpec.turnaroundWindow,
        assumptions: [
          `${activePricing.provider} prohibits stacking Batch API and prompt caching on the same requests.`,
          `On the ${Math.round(batchShare * 100)}% batch-eligible share, prompt caching already lowers cost to $${currentCostOnShare.toFixed(2)} vs $${pureBatchCostOnShare.toFixed(2)} under Batch API.`,
        ],
        limitations: [
          "Batch processing skipped to prevent illegal discount stacking and preserve the higher prompt-caching savings.",
        ],
      },
      inputCostAfterBatch: currentInputCost,
      outputCostAfterBatch: currentOutputCost,
      totalCostAfterBatch: costBeforeStrategy,
    };
  }

  const remainingShare = 1 - batchShare;
  const newInputCost = roundUsd(
    currentInputCost * remainingShare + pureBatchInputOnShare
  );
  const newOutputCost = roundUsd(
    currentOutputCost * remainingShare + pureBatchOutputOnShare
  );
  const totalAfter = roundUsd(newInputCost + newOutputCost);
  const appliedSavings = Math.max(0, roundUsd(costBeforeStrategy - totalAfter));
  const savingsPct =
    costBeforeStrategy > 0
      ? roundUsd((appliedSavings / costBeforeStrategy) * 100, 2)
      : 0;

  return {
    result: {
      id: "batch_processing",
      title: "Batch processing",
      status: "applied",
      applied: true,
      eligible: true,
      stacksWithCaching: false,
      batchEligibleShare: batchShare,
      costBeforeStrategy,
      costAfterStrategy: totalAfter,
      appliedSavings,
      savingsPercentage: savingsPct,
      turnaroundWindow: batchSpec.turnaroundWindow,
      assumptions: [
        `${activePricing.provider} prohibits stacking Batch API with prompt caching. On the ${Math.round(batchShare * 100)}% batch-eligible share, Batch API ($${pureBatchCostOnShare.toFixed(2)}) beats post-cache pricing ($${currentCostOnShare.toFixed(2)}).`,
        "Only the incremental difference is credited so caching and batch savings are never double-counted.",
      ],
      limitations: [
        batchSpec.notes,
        `Turnaround SLA: ${batchSpec.turnaroundWindow}.`,
      ],
    },
    inputCostAfterBatch: newInputCost,
    outputCostAfterBatch: newOutputCost,
    totalCostAfterBatch: totalAfter,
  };
}
