import { roundUsd } from "../cost-engine";
import { findModelPricing, getModelPricing } from "../pricing";
import type { DowngradeStrategyResult } from "../../types/optimization";
import type { ModelPricing } from "../../types/pricing";
import type { Workload } from "../../types/workload";

export function evaluateModelDowngrade(
  workload: Workload,
  baselinePricing: ModelPricing,
  baselineMonthlyCost: number
): {
  result: DowngradeStrategyResult;
  activePricing: ModelPricing;
  costAfterDowngrade: number;
  inputCostAfterDowngrade: number;
  outputCostAfterDowngrade: number;
} {
  const baselineInputCost = roundUsd(
    (workload.monthlyInputTokens / 1_000_000) *
      baselinePricing.inputPricePerMillion
  );
  const baselineOutputCost = roundUsd(
    (workload.monthlyOutputTokens / 1_000_000) *
      baselinePricing.outputPricePerMillion
  );

  // Allow user to specify a custom downgrade target on the same provider, or use catalog recommendation.
  const explicitTarget = workload.approvedDowngradeModel
    ? findModelPricing(workload.provider, workload.approvedDowngradeModel)
    : null;

  const catalogTarget = baselinePricing.recommendedDowngrade
    ? findModelPricing(
        baselinePricing.recommendedDowngrade.provider,
        baselinePricing.recommendedDowngrade.model
      )
    : null;

  const targetPricing = explicitTarget ?? catalogTarget;

  if (!targetPricing || targetPricing.model === baselinePricing.model) {
    return {
      result: {
        id: "model_downgrade",
        title: "Model downgrade",
        status: "not_applicable",
        applied: false,
        originalProvider: workload.provider,
        originalModel: baselinePricing.model,
        recommendedProvider: null,
        recommendedModel: null,
        originalCost: baselineMonthlyCost,
        projectedCost: baselineMonthlyCost,
        appliedSavings: 0,
        potentialSavings: 0,
        savingsPercentage: 0,
        rationale:
          "This workload is already running on the lowest-cost verified tier for this provider.",
        qualityCaveat: "No downgrade recommended.",
        assumptions: [
          `Evaluated ${baselinePricing.displayName ?? baselinePricing.model} against lower-tier verified models on ${workload.provider}.`,
        ],
      },
      activePricing: baselinePricing,
      costAfterDowngrade: baselineMonthlyCost,
      inputCostAfterDowngrade: baselineInputCost,
      outputCostAfterDowngrade: baselineOutputCost,
    };
  }

  const targetInputCost = roundUsd(
    (workload.monthlyInputTokens / 1_000_000) *
      targetPricing.inputPricePerMillion
  );
  const targetOutputCost = roundUsd(
    (workload.monthlyOutputTokens / 1_000_000) *
      targetPricing.outputPricePerMillion
  );
  const targetTotalCost = roundUsd(targetInputCost + targetOutputCost);
  const potentialSavings = Math.max(
    0,
    roundUsd(baselineMonthlyCost - targetTotalCost)
  );

  if (potentialSavings <= 0) {
    return {
      result: {
        id: "model_downgrade",
        title: "Model downgrade",
        status: "not_applicable",
        applied: false,
        originalProvider: workload.provider,
        originalModel: baselinePricing.model,
        recommendedProvider: null,
        recommendedModel: null,
        originalCost: baselineMonthlyCost,
        projectedCost: baselineMonthlyCost,
        appliedSavings: 0,
        potentialSavings: 0,
        savingsPercentage: 0,
        rationale: "Selected target model does not reduce monthly cost.",
        qualityCaveat: "No downgrade recommended.",
        assumptions: [],
      },
      activePricing: baselinePricing,
      costAfterDowngrade: baselineMonthlyCost,
      inputCostAfterDowngrade: baselineInputCost,
      outputCostAfterDowngrade: baselineOutputCost,
    };
  }

  const approved = Boolean(workload.downgradeApproved);
  const rationale =
    baselinePricing.recommendedDowngrade?.model === targetPricing.model
      ? baselinePricing.recommendedDowngrade.rationale
      : `Switching from ${baselinePricing.model} to ${targetPricing.model} lowers verified token pricing.`;
  const qualityCaveat =
    baselinePricing.recommendedDowngrade?.model === targetPricing.model
      ? baselinePricing.recommendedDowngrade.qualityCaveat
      : "Lower-tier models can reduce complex reasoning or instruction adherence; validate on an evaluation dataset before deploying.";

  const savingsPct =
    baselineMonthlyCost > 0
      ? roundUsd((potentialSavings / baselineMonthlyCost) * 100, 2)
      : 0;

  return {
    result: {
      id: "model_downgrade",
      title: "Model downgrade",
      status: approved ? "applied" : "recommended_pending_approval",
      applied: approved,
      originalProvider: workload.provider,
      originalModel: baselinePricing.model,
      recommendedProvider: targetPricing.provider,
      recommendedModel: targetPricing.model,
      originalCost: baselineMonthlyCost,
      projectedCost: targetTotalCost,
      appliedSavings: approved ? potentialSavings : 0,
      potentialSavings,
      savingsPercentage: savingsPct,
      rationale,
      qualityCaveat,
      assumptions: [
        `Evaluated verified rates: ${baselinePricing.model} ($${baselinePricing.inputPricePerMillion}/M in, $${baselinePricing.outputPricePerMillion}/M out) vs ${targetPricing.model} ($${targetPricing.inputPricePerMillion}/M in, $${targetPricing.outputPricePerMillion}/M out).`,
        approved
          ? "User approved downgrade; subsequent strategies (caching, batch, committed use) are evaluated against the downgraded model to avoid double-counting."
          : "Pending user approval: quality-sensitive model changes are excluded from applied totals until explicitly approved.",
      ],
    },
    activePricing: approved ? getModelPricing(targetPricing.provider, targetPricing.model) : baselinePricing,
    costAfterDowngrade: approved ? targetTotalCost : baselineMonthlyCost,
    inputCostAfterDowngrade: approved ? targetInputCost : baselineInputCost,
    outputCostAfterDowngrade: approved ? targetOutputCost : baselineOutputCost,
  };
}
