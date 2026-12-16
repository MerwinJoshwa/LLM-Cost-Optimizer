import type { ModelTier } from "./pricing";
import type { Provider, RoutingSegmentTier } from "./workload";

export type StrategyId =
  | "model_downgrade"
  | "prompt_caching"
  | "batch_processing"
  | "smart_routing"
  | "committed_use";

export type StrategyStatus =
  | "applied"
  | "recommended_pending_approval"
  | "not_applicable"
  | "skipped_conflict";

export type ModelComparisonOption = {
  provider: Provider;
  model: string;
  displayName: string;
  tier: ModelTier;
  monthlyCost: number;
  monthlySavingsVsBaseline: number;
  savingsPercentage: number;
  tradeOff: string;
  sourceUrl: string;
  isCurrent: boolean;
  isRecommended: boolean;
};

export type DowngradeStrategyResult = {
  id: "model_downgrade";
  title: string;
  status: StrategyStatus;
  applied: boolean;
  originalProvider: Provider;
  originalModel: string;
  recommendedProvider: Provider | null;
  recommendedModel: string | null;
  originalCost: number;
  projectedCost: number;
  /** Applied savings included in final pipeline (0 unless user approved). */
  appliedSavings: number;
  /** Potential savings if user approves downgrade. */
  potentialSavings: number;
  savingsPercentage: number;
  rationale: string;
  qualityCaveat: string;
  assumptions: string[];
};

export type CachingStrategyResult = {
  id: "prompt_caching";
  title: string;
  status: StrategyStatus;
  applied: boolean;
  eligible: boolean;
  providerMinTokens: number | null;
  estimatedPrefixTokensPerRequest: number;
  cacheableInputShare: number;
  cacheHitRate: number;
  uncachedInputTokens: number;
  cacheWriteTokens: number;
  cacheReadTokens: number;
  costBeforeStrategy: number;
  costAfterStrategy: number;
  appliedSavings: number;
  savingsPercentage: number;
  assumptions: string[];
  limitations: string[];
};

export type BatchStrategyResult = {
  id: "batch_processing";
  title: string;
  status: StrategyStatus;
  applied: boolean;
  eligible: boolean;
  stacksWithCaching: boolean;
  batchEligibleShare: number;
  costBeforeStrategy: number;
  costAfterStrategy: number;
  appliedSavings: number;
  savingsPercentage: number;
  turnaroundWindow: string | null;
  assumptions: string[];
  limitations: string[];
};

export type SegmentCostBreakdown = {
  tier: RoutingSegmentTier;
  label: string;
  share: number;
  provider: Provider;
  model: string;
  monthlyInputTokens: number;
  monthlyOutputTokens: number;
  segmentCost: number;
};

export type SmartRoutingStrategyResult = {
  id: "smart_routing";
  title: string;
  status: StrategyStatus;
  applied: boolean;
  costBeforeStrategy: number;
  projectedCost: number;
  appliedSavings: number;
  potentialSavings: number;
  savingsPercentage: number;
  segments: SegmentCostBreakdown[];
  assumptions: string[];
  tradeOffs: string[];
};

export type CommittedUseStrategyResult = {
  id: "committed_use";
  title: string;
  status: StrategyStatus;
  applied: boolean;
  applicableBaseline: number;
  discountRate: number;
  projectedCost: number;
  appliedSavings: number;
  savingsPercentage: number;
  assumptions: string[];
  eligibilityNotes: string;
};

export type WorkloadOptimizationResult = {
  workloadId: string;
  workloadName: string;
  provider: Provider;
  model: string;
  baselineInputCost: number;
  baselineOutputCost: number;
  baselineMonthlyCost: number;
  baselineAnnualCost: number;
  finalOptimizedMonthlyCost: number;
  finalOptimizedAnnualCost: number;
  totalMonthlySavings: number;
  totalAnnualSavings: number;
  totalSavingsPercentage: number;
  activeModelAfterOptimization: string;
  topModelOptions: ModelComparisonOption[];
  strategies: {
    modelDowngrade: DowngradeStrategyResult;
    promptCaching: CachingStrategyResult;
    batchProcessing: BatchStrategyResult;
    smartRouting: SmartRoutingStrategyResult;
    committedUse: CommittedUseStrategyResult;
  };
  assumptions: string[];
  limitations: string[];
};

export type StrategyAggregate = {
  id: StrategyId;
  label: string;
  monthlySavings: number;
  annualSavings: number;
  appliedWorkloadsCount: number;
};

export type PortfolioOptimizationResult = {
  workloadCount: number;
  baselineMonthlyCost: number;
  baselineAnnualCost: number;
  baselineInputCost: number;
  baselineOutputCost: number;
  totalRequestsPerMonth: number;
  averageCostPerRequest: number;
  optimizedMonthlyCost: number;
  optimizedAnnualCost: number;
  totalMonthlySavings: number;
  totalAnnualSavings: number;
  totalSavingsPercentage: number;
  potentialUnapprovedMonthlySavings: number;
  strategyBreakdown: StrategyAggregate[];
  byProvider: Array<{
    provider: Provider;
    baselineCost: number;
    optimizedCost: number;
    savings: number;
    workloadCount: number;
  }>;
  byModel: Array<{
    provider: Provider;
    model: string;
    baselineCost: number;
    optimizedCost: number;
    savings: number;
    workloadCount: number;
  }>;
  workloads: WorkloadOptimizationResult[];
  conversionState: "high_savings" | "standard_savings" | "no_significant_savings";
  assumptions: string[];
  limitations: string[];
};
