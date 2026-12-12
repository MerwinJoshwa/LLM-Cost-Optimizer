
import type { Provider } from "./workload";

export type ModelPricing = {
  provider: Provider;
  model: string;

  // USD per one million tokens
  inputPricePerMillion: number;
  outputPricePerMillion: number;
};