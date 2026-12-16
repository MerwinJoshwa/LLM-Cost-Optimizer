export type Provider =
  | "OpenAI"
  | "Anthropic"
  | "Google"
  | "Mistral"
  | "DeepSeek"
  | "Groq";

export type TaskType =
  | "chat"
  | "classification_extraction"
  | "summarisation"
  | "code_generation"
  | "rag_qa"
  | "agentic_multi_step";

export type QualityRequirement =
  | "must_stay_frontier"
  | "good_enough"
  | "cheapest_that_works";

export type WorkloadUseCase =
  | "support"
  | "extraction"
  | "coding"
  | "classification"
  | "reasoning"
  | "summarization"
  | "general";

export type LatencyTolerance = "realtime" | "flexible_24h";

export type RoutingSegmentTier = "simple" | "standard" | "complex";

export type RoutingSegment = {
  tier: RoutingSegmentTier;
  label: string;
  /** Share of workload requests/tokens routed to this segment (0..1, sum across segments = 1). */
  share: number;
  provider: Provider;
  model: string;
};

export type Workload = {
  id: string;
  name: string;
  provider: Provider;
  model: string;

  // Monthly token usage
  monthlyInputTokens: number;
  monthlyOutputTokens: number;

  // Monthly API request volume
  requestsPerMonth: number;

  // Optimization eligibility
  cachingEligible: boolean;
  batchEligible: boolean;

  // Task & quality controls
  taskType?: TaskType;
  qualityRequirement?: QualityRequirement;
  avgInputTokensPerRequest?: number;
  avgOutputTokensPerRequest?: number;

  // Optional deterministic optimization controls (defaults applied when omitted)
  useCase?: WorkloadUseCase;
  /** Share of monthly input tokens belonging to a repeatable prefix eligible for caching (0..1). */
  cacheableInputShare?: number;
  /** Expected cache hit rate for cacheable input tokens (0..1). */
  cacheHitRate?: number;
  /** Share of requests/tokens that can run asynchronously in a batch window (0..1). */
  batchEligibleShare?: number;
  latencyTolerance?: LatencyTolerance;
  /** Explicit user approval for Strategy 1 (Model Downgrade). */
  downgradeApproved?: boolean;
  approvedDowngradeModel?: string | null;
  approvedDowngradeProvider?: Provider | null;
  /** Explicit user opt-in for Strategy 4 (Smart Routing). */
  routingEnabled?: boolean;
  routingSegments?: RoutingSegment[];
  /** Whether workload is eligible for Meterline committed-use offering. */
  committedUseEligible?: boolean;
  source?: "manual" | "ai-extracted" | "ai-edited";
};
