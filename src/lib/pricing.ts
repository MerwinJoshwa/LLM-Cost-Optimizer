
import { MODEL_PRICING } from "../data/model-pricing";
import type { Provider } from "../types/workload";

export function getModelPricing(provider: Provider, model: string) {
  const pricing = MODEL_PRICING.find(
    (item) => item.provider === provider && item.model === model
  );

  if (!pricing) {
    throw new Error(`Pricing not found for ${provider} ${model}`);
  }

  return pricing;
}

export function getAvailableModels(provider: Provider) {
  return MODEL_PRICING.filter((item) => item.provider === provider);
}