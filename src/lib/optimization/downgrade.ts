import { MODEL_PRICING } from "../../data/model-pricing";
import { roundUsd } from "../cost-engine";
import { findModelPricing, getModelPricing } from "../pricing";
import type {
  DowngradeStrategyResult,
  ModelComparisonOption,
} from "../../types/optimization";
import type { ModelPricing, ModelTier } from "../../types/pricing";
import type { QualityRequirement, TaskType, Workload } from "../../types/workload";

function computeMonthlyTokenCost(workload: Workload, pricing: ModelPricing): number {
  const input =
    (workload.monthlyInputTokens / 1_000_000) * pricing.inputPricePerMillion;
  const output =
    (workload.monthlyOutputTokens / 1_000_000) * pricing.outputPricePerMillion;
  return roundUsd(input + output);
}

function tierMeetsRequirement(
  tier: ModelTier,
  requirement: QualityRequirement
): boolean {
  if (requirement === "must_stay_frontier") {
    return tier === "flagship";
  }
  if (requirement === "good_enough") {
    return tier === "flagship" || tier === "mid";
  }
  return true;
}

function modelMatchesTask(pricing: ModelPricing, taskType?: TaskType): boolean {
  if (!taskType || !pricing.recommendedTasks || pricing.recommendedTasks.length === 0) {
    return true;
  }
  return pricing.recommendedTasks.includes(taskType);
}

function selectTargetForRequirements(
  workload: Workload,
  baselinePricing: ModelPricing,
  baselineMonthlyCost: number
): ModelPricing | null {
  if (workload.approvedDowngradeModel) {
    const provider = workload.approvedDowngradeProvider ?? workload.provider;
    const explicit = findModelPricing(provider, workload.approvedDowngradeModel);
    if (explicit) return explicit;
  }

  const qualityReq: QualityRequirement =
    workload.qualityRequirement ?? "good_enough";
  const taskType = workload.taskType;

  // If user didn't restrict to frontier and catalog has a direct same-provider recommendation
  // whose tier satisfies the quality requirement and task type, prefer same-provider continuity.
  if (baselinePricing.recommendedDowngrade) {
    const direct = findModelPricing(
      baselinePricing.recommendedDowngrade.provider,
      baselinePricing.recommendedDowngrade.model
    );
    if (
      direct &&
      tierMeetsRequirement(direct.tier ?? "mid", qualityReq) &&
      modelMatchesTask(direct, taskType)
    ) {
      const cost = computeMonthlyTokenCost(workload, direct);
      if (cost < baselineMonthlyCost) {
        return direct;
      }
    }
  }

  // Otherwise pick the cheapest verified model whose tier and task suitability meet requirements.
  const candidates = MODEL_PRICING.filter(
    (item) =>
      item.availability !== "unavailable" &&
      item.model !== baselinePricing.model &&
      tierMeetsRequirement(item.tier ?? "mid", qualityReq) &&
      modelMatchesTask(item, taskType)
  )
    .map((item) => ({
      item,
      cost: computeMonthlyTokenCost(workload, item),
    }))
    .filter((entry) => entry.cost < baselineMonthlyCost)
    .sort((a, b) => a.cost - b.cost);

  return candidates[0]?.item ?? null;
}

export function buildTopModelOptions(
  workload: Workload,
  baselinePricing: ModelPricing,
  baselineMonthlyCost: number,
  recommendedModel: ModelPricing | null
): ModelComparisonOption[] {
  const qualityReq: QualityRequirement =
    workload.qualityRequirement ?? "good_enough";
  const taskType = workload.taskType;

  // Deduplicate alias entries like gemini-flash vs gemini-2.5-flash
  const seenDisplay = new Set<string>();
  const eligible = MODEL_PRICING.filter((item) => {
    if (item.availability === "unavailable") return false;
    if (item.model === "gemini-flash" && baselinePricing.model !== "gemini-flash") {
      return false;
    }
    if (item.model === "claude-sonnet" && baselinePricing.model !== "claude-sonnet") {
      return false;
    }
    const key = `${item.provider}::${item.displayName ?? item.model}`;
    if (seenDisplay.has(key)) return false;
    seenDisplay.add(key);

    if (item.provider === baselinePricing.provider && item.model === baselinePricing.model) {
      return true;
    }
    if (recommendedModel && item.provider === recommendedModel.provider && item.model === recommendedModel.model) {
      return true;
    }
    return (
      tierMeetsRequirement(item.tier ?? "mid", qualityReq) &&
      modelMatchesTask(item, taskType)
    );
  });

  const scored = eligible
    .map((item) => {
      const monthlyCost = computeMonthlyTokenCost(workload, item);
      const savings = roundUsd(baselineMonthlyCost - monthlyCost);
      const pct =
        baselineMonthlyCost > 0
          ? roundUsd((savings / baselineMonthlyCost) * 100, 1)
          : 0;
      const isCurrent =
        item.provider === baselinePricing.provider &&
        item.model === baselinePricing.model;
      const isRecommended = Boolean(
        recommendedModel &&
          item.provider === recommendedModel.provider &&
          item.model === recommendedModel.model
      );

      let tradeOff =
        item.qualitySummary ??
        `${item.tier ?? "mid"} tier model on ${item.provider}.`;
      if (isCurrent) {
        tradeOff = `Current baseline model. ${tradeOff}`;
      } else if (item.provider !== baselinePricing.provider) {
        tradeOff = `Cross-provider migration (${baselinePricing.provider} → ${item.provider}). ${tradeOff}`;
      }

      return {
        provider: item.provider,
        model: item.model,
        displayName: item.displayName ?? item.model,
        tier: (item.tier ?? "mid") as ModelTier,
        monthlyCost,
        monthlySavingsVsBaseline: savings,
        savingsPercentage: pct,
        tradeOff,
        sourceUrl: item.sourceUrl ?? "https://openai.com/api/pricing/",
        isCurrent,
        isRecommended,
      };
    })
    .sort((a, b) => a.monthlyCost - b.monthlyCost);

  const topThree: ModelComparisonOption[] = [];
  const rec = scored.find((s) => s.isRecommended);
  if (rec) topThree.push(rec);

  for (const option of scored) {
    if (topThree.length >= 3) break;
    if (!topThree.some((t) => t.provider === option.provider && t.model === option.model)) {
      topThree.push(option);
    }
  }

  return topThree;
}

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
  topModelOptions: ModelComparisonOption[];
} {
  const baselineInputCost = roundUsd(
    (workload.monthlyInputTokens / 1_000_000) *
      baselinePricing.inputPricePerMillion
  );
  const baselineOutputCost = roundUsd(
    (workload.monthlyOutputTokens / 1_000_000) *
      baselinePricing.outputPricePerMillion
  );

  const targetPricing = selectTargetForRequirements(
    workload,
    baselinePricing,
    baselineMonthlyCost
  );

  const topModelOptions = buildTopModelOptions(
    workload,
    baselinePricing,
    baselineMonthlyCost,
    targetPricing
  );

  if (!targetPricing || targetPricing.model === baselinePricing.model) {
    const frontierNote =
      workload.qualityRequirement === "must_stay_frontier"
        ? "Quality requirement is locked to 'must stay frontier', and no cheaper frontier model lowers cost below this baseline."
        : "This workload is already running on the lowest-cost verified model matching your task and quality requirements.";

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
        rationale: frontierNote,
        qualityCaveat: "No downgrade recommended.",
        assumptions: [
          `Evaluated ${baselinePricing.displayName ?? baselinePricing.model} for task "${workload.taskType ?? "general"}" under "${workload.qualityRequirement ?? "good_enough"}" quality tier.`,
        ],
      },
      activePricing: baselinePricing,
      costAfterDowngrade: baselineMonthlyCost,
      inputCostAfterDowngrade: baselineInputCost,
      outputCostAfterDowngrade: baselineOutputCost,
      topModelOptions,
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
      topModelOptions,
    };
  }

  const approved = Boolean(workload.downgradeApproved);
  const rationale =
    baselinePricing.recommendedDowngrade?.model === targetPricing.model
      ? baselinePricing.recommendedDowngrade.rationale
      : `${targetPricing.displayName ?? targetPricing.model} (${targetPricing.provider}) meets the "${workload.qualityRequirement ?? "good_enough"}" bar for ${workload.taskType ?? "general"} tasks at lower token rates.`;
  const qualityCaveat =
    baselinePricing.recommendedDowngrade?.model === targetPricing.model
      ? baselinePricing.recommendedDowngrade.qualityCaveat
      : `${targetPricing.qualitySummary ?? "Different model architecture."} Validate prompt adherence on a 50–100 prompt evaluation sample before cutover.`;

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
    activePricing: approved
      ? getModelPricing(targetPricing.provider, targetPricing.model)
      : baselinePricing,
    costAfterDowngrade: approved ? targetTotalCost : baselineMonthlyCost,
    inputCostAfterDowngrade: approved ? targetInputCost : baselineInputCost,
    outputCostAfterDowngrade: approved ? targetOutputCost : baselineOutputCost,
    topModelOptions,
  };
}
