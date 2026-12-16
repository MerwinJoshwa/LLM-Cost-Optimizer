import type { Provider, TaskType } from "./workload";

export type ModelTier = "budget" | "mid" | "flagship";

export type CachePricingSpec = {
  supported: boolean;
  /** USD per 1M cached input tokens read. Null when unavailable or unsupported. */
  readPricePerMillion: number | null;
  /** USD per 1M input tokens written to cache (null means standard input rate applies, i.e., no surcharge). */
  writePricePerMillion: number | null;
  /** Minimum prompt prefix tokens required before provider caching activates. */
  minTokens: number;
  ttlLabel: string;
  /** Whether provider allows stacking prompt caching discounts with Batch API discounts. */
  stacksWithBatch: boolean;
  notes: string;
};

export type BatchPricingSpec = {
  supported: boolean;
  inputPricePerMillion: number | null;
  outputPricePerMillion: number | null;
  /** Discount fraction relative to standard rates (e.g., 0.5 = 50% off). */
  discountFraction: number;
  turnaroundWindow: string;
  stacksWithCaching: boolean;
  notes: string;
};

export type DowngradeTarget = {
  provider: Provider;
  model: string;
  rationale: string;
  qualityCaveat: string;
};

export type ModelPricing = {
  provider: Provider;
  model: string;
  displayName?: string;
  tier?: ModelTier;
  status?: "active" | "legacy";
  contextWindow?: number;

  // USD per one million tokens
  inputPricePerMillion: number;
  outputPricePerMillion: number;

  cachePricing?: CachePricingSpec;
  batchPricing?: BatchPricingSpec;
  recommendedDowngrade?: DowngradeTarget | null;

  /** Task types where this model meets strong production quality bars. */
  recommendedTasks?: TaskType[];
  qualitySummary?: string;
  benchmarkSourceUrl?: string;

  effectiveDate?: string;
  sourceUrl?: string;
  lastVerifiedDate?: string;
  availability?: "verified" | "unavailable";
};
