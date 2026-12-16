import { MODEL_PRICING } from "../data/model-pricing";
import type { ModelPricing } from "../types/pricing";
import type { Provider } from "../types/workload";

const MODEL_ALIASES: Record<string, { provider: Provider; model: string }> = {
  "claude-3.5-sonnet": { provider: "Anthropic", model: "claude-sonnet" },
  "claude-3-5-sonnet": { provider: "Anthropic", model: "claude-sonnet" },
  "claude-sonnet-4": { provider: "Anthropic", model: "claude-sonnet" },
  "gemini-2.5-flash-latest": { provider: "Google", model: "gemini-2.5-flash" },
  "deepseek-chat": { provider: "DeepSeek", model: "deepseek-flash" },
  "deepseek-reasoner": { provider: "DeepSeek", model: "deepseek-v4-pro" },
};

export function resolveModelKey(provider: Provider, model: string): string {
  const normalized = model.trim().toLowerCase();
  const alias = MODEL_ALIASES[normalized];
  if (alias && alias.provider === provider) {
    return alias.model;
  }
  return model.trim();
}

export function findModelPricing(
  provider: Provider,
  model: string
): ModelPricing | null {
  const resolved = resolveModelKey(provider, model);
  const direct = MODEL_PRICING.find(
    (item) =>
      item.provider === provider &&
      item.model.toLowerCase() === resolved.toLowerCase()
  );
  if (!direct || direct.availability === "unavailable") {
    return null;
  }
  return direct;
}

export function getModelPricing(provider: Provider, model: string): ModelPricing {
  const pricing = findModelPricing(provider, model);

  if (!pricing) {
    throw new Error(`Verified pricing unavailable for ${provider} ${model}`);
  }

  return pricing;
}

export function getAvailableModels(provider: Provider): ModelPricing[] {
  return MODEL_PRICING.filter(
    (item) => item.provider === provider && item.availability !== "unavailable"
  );
}

export function getAllProviders(): Provider[] {
  return ["OpenAI", "Anthropic", "Google", "Mistral", "DeepSeek", "Groq"];
}
