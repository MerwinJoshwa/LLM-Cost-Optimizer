
import type { ModelPricing } from "../types/pricing";

export const MODEL_PRICING: ModelPricing[] = [
  // OpenAI
  {
    provider: "OpenAI",
    model: "gpt-4.1",
    inputPricePerMillion: 2.0,
    outputPricePerMillion: 8.0,
  },
  {
    provider: "OpenAI",
    model: "gpt-4.1-mini",
    inputPricePerMillion: 0.4,
    outputPricePerMillion: 1.6,
  },

  // Anthropic
  {
    provider: "Anthropic",
    model: "claude-sonnet",
    inputPricePerMillion: 3.0,
    outputPricePerMillion: 15.0,
  },

  // Google
  {
    provider: "Google",
    model: "gemini-flash",
    inputPricePerMillion: 0.3,
    outputPricePerMillion: 2.5,
  },
];
