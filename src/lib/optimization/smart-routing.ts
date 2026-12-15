import { roundUsd } from "../cost-engine";
import { findModelPricing } from "../pricing";
import type {
  SegmentCostBreakdown,
  SmartRoutingStrategyResult,
} from "../../types/optimization";
import type { ModelPricing } from "../../types/pricing";
import type { Provider, RoutingSegment, Workload } from "../../types/workload";
import { evaluatePromptCaching } from "./prompt-caching";
import { evaluateBatchProcessing } from "./batch-processing";

function getDefaultRoutingSegments(
  provider: Provider,
  activePricing: ModelPricing
): RoutingSegment[] {
  if (provider === "OpenAI") {
    const complexModel =
      activePricing.model === "gpt-5"
        ? "gpt-5"
        : activePricing.model === "gpt-4o"
          ? "gpt-4o"
          : "gpt-4.1";
    return [
      {
        tier: "simple",
        label: "Simple classification & triage",
        share: 0.5,
        provider: "OpenAI",
        model: "gpt-4.1-nano",
      },
      {
        tier: "standard",
        label: "Standard generation & extraction",
        share: 0.35,
        provider: "OpenAI",
        model: "gpt-4.1-mini",
      },
      {
        tier: "complex",
        label: "Complex reasoning & escalations",
        share: 0.15,
        provider: "OpenAI",
        model: complexModel,
      },
    ];
  }

  if (provider === "Anthropic") {
    const complexModel =
      activePricing.model === "claude-opus-5-5"
        ? "claude-opus-5-5"
        : activePricing.model === "claude-sonnet"
          ? "claude-sonnet"
          : "claude-sonnet-5-5";
    return [
      {
        tier: "simple",
        label: "Simple classification & routing",
        share: 0.5,
        provider: "Anthropic",
        model: "claude-haiku-5-5",
      },
      {
        tier: "standard",
        label: "Standard synthesis & coding",
        share: 0.35,
        provider: "Anthropic",
        model: "claude-sonnet-5-5",
      },
      {
        tier: "complex",
        label: "Complex multi-step reasoning",
        share: 0.15,
        provider: "Anthropic",
        model: complexModel,
      },
    ];
  }

  return [
    {
      tier: "simple",
      label: "Simple extraction & classification",
      share: 0.5,
      provider: "Google",
      model: "gemini-2.5-flash",
    },
    {
      tier: "standard",
      label: "Standard multimodal & summary",
      share: 0.35,
      provider: "Google",
      model: "gemini-2.5-flash",
    },
    {
      tier: "complex",
      label: "Complex reasoning & long-context",
      share: 0.15,
      provider: "Google",
      model: "gemini-2.5-pro",
    },
  ];
}

export function evaluateSmartRouting(
  workload: Workload,
  activePricing: ModelPricing,
  costBeforeRouting: number
): {
  result: SmartRoutingStrategyResult;
  costAfterRouting: number;
} {
  // If workload already sits on a budget tier and no custom routing segments were provided,
  // multi-tier routing back up to flagship would increase cost.
  const hasCustomSegments =
    Array.isArray(workload.routingSegments) &&
    workload.routingSegments.length > 0;

  if (activePricing.tier === "budget" && !hasCustomSegments) {
    return {
      result: {
        id: "smart_routing",
        title: "Smart routing",
        status: "not_applicable",
        applied: false,
        costBeforeStrategy: costBeforeRouting,
        projectedCost: costBeforeRouting,
        appliedSavings: 0,
        potentialSavings: 0,
        savingsPercentage: 0,
        segments: [],
        assumptions: [
          `Workload is already running on a budget-tier model (${activePricing.model}).`,
        ],
        tradeOffs: [
          "Routing portions of traffic to higher-tier models would increase rather than reduce cost.",
        ],
      },
      costAfterRouting: costBeforeRouting,
    };
  }

  const candidateSegments = hasCustomSegments
    ? workload.routingSegments!
    : getDefaultRoutingSegments(workload.provider, activePricing);

  const shareTotal = candidateSegments.reduce((sum, s) => sum + s.share, 0);
  if (Math.abs(shareTotal - 1) > 0.01) {
    return {
      result: {
        id: "smart_routing",
        title: "Smart routing",
        status: "not_applicable",
        applied: false,
        costBeforeStrategy: costBeforeRouting,
        projectedCost: costBeforeRouting,
        appliedSavings: 0,
        potentialSavings: 0,
        savingsPercentage: 0,
        segments: [],
        assumptions: [],
        tradeOffs: [
          "Smart routing segment shares must sum to 100% before routing savings can be calculated.",
        ],
      },
      costAfterRouting: costBeforeRouting,
    };
  }

  const segmentsBreakdown: SegmentCostBreakdown[] = [];
  let projectedTotal = 0;

  for (const segment of candidateSegments) {
    const segPricing = findModelPricing(segment.provider, segment.model);
    if (!segPricing) {
      return {
        result: {
          id: "smart_routing",
          title: "Smart routing",
          status: "not_applicable",
          applied: false,
          costBeforeStrategy: costBeforeRouting,
          projectedCost: costBeforeRouting,
          appliedSavings: 0,
          potentialSavings: 0,
          savingsPercentage: 0,
          segments: [],
          assumptions: [],
          tradeOffs: [
            `Verified pricing unavailable for routing segment model ${segment.provider} ${segment.model}.`,
          ],
        },
        costAfterRouting: costBeforeRouting,
      };
    }

    const segInputTokens = Math.round(
      workload.monthlyInputTokens * segment.share
    );
    const segOutputTokens = Math.round(
      workload.monthlyOutputTokens * segment.share
    );
    const segRequests = Math.max(
      1,
      Math.round(workload.requestsPerMonth * segment.share)
    );

    const segWorkload: Workload = {
      ...workload,
      provider: segment.provider,
      model: segPricing.model,
      monthlyInputTokens: segInputTokens,
      monthlyOutputTokens: segOutputTokens,
      requestsPerMonth: segRequests,
    };

    const segBaseInputCost = roundUsd(
      (segInputTokens / 1_000_000) * segPricing.inputPricePerMillion
    );
    const segBaseOutputCost = roundUsd(
      (segOutputTokens / 1_000_000) * segPricing.outputPricePerMillion
    );

    // Evaluate the exact same caching + batch eligibility rules on each segment's model
    // so comparing against `costBeforeRouting` never double-counts Strategies 2 or 3.
    const cacheEval = evaluatePromptCaching(
      segWorkload,
      segPricing,
      segBaseInputCost,
      segBaseOutputCost
    );
    const batchEval = evaluateBatchProcessing(
      segWorkload,
      segPricing,
      cacheEval.inputCostAfterCaching,
      segBaseOutputCost,
      cacheEval.cachingApplied
    );

    const segmentCost = roundUsd(batchEval.totalCostAfterBatch);
    projectedTotal = roundUsd(projectedTotal + segmentCost);

    segmentsBreakdown.push({
      tier: segment.tier,
      label: segment.label,
      share: segment.share,
      provider: segment.provider,
      model: segPricing.model,
      monthlyInputTokens: segInputTokens,
      monthlyOutputTokens: segOutputTokens,
      segmentCost,
    });
  }

  const potentialSavings = Math.max(
    0,
    roundUsd(costBeforeRouting - projectedTotal)
  );
  const savingsPct =
    costBeforeRouting > 0
      ? roundUsd((potentialSavings / costBeforeRouting) * 100, 2)
      : 0;
  const applied = Boolean(workload.routingEnabled) && potentialSavings > 0;

  if (potentialSavings <= 0) {
    return {
      result: {
        id: "smart_routing",
        title: "Smart routing",
        status: "not_applicable",
        applied: false,
        costBeforeStrategy: costBeforeRouting,
        projectedCost: costBeforeRouting,
        appliedSavings: 0,
        potentialSavings: 0,
        savingsPercentage: 0,
        segments: segmentsBreakdown,
        assumptions: [
          "Evaluated segment-aware pricing across configured tiers.",
        ],
        tradeOffs: [
          "Configured routing mix does not reduce cost below the current active model.",
        ],
      },
      costAfterRouting: costBeforeRouting,
    };
  }

  return {
    result: {
      id: "smart_routing",
      title: "Smart routing",
      status: applied ? "applied" : "recommended_pending_approval",
      applied,
      costBeforeStrategy: costBeforeRouting,
      projectedCost: projectedTotal,
      appliedSavings: applied ? potentialSavings : 0,
      potentialSavings,
      savingsPercentage: savingsPct,
      segments: segmentsBreakdown,
      assumptions: [
        "Each traffic segment is priced independently using its assigned model's token rates and applicable caching/batch rules.",
        "Compared directly against post-cache/post-batch single-model cost to eliminate double-counting.",
      ],
      tradeOffs: [
        "Requires a lightweight classifier or rule-based router (latency overhead ~5–30ms) to score request complexity.",
        "Misrouted complex prompts can lower response quality; log and audit fallback rates.",
      ],
    },
    costAfterRouting: applied ? projectedTotal : costBeforeRouting,
  };
}
