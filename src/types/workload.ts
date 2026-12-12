
export type Provider = "OpenAI" | "Anthropic" | "Google";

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
};
