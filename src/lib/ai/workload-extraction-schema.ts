
import { z } from "zod";

export const workloadExtractionSchema = z.object({
  name: z.string().nullable(),

  provider: z
    .enum(["OpenAI", "Anthropic", "Google"])
    .nullable(),

  model: z.string().nullable(),

  monthlyInputTokens: z
    .number()
    .int()
    .nonnegative()
    .nullable(),

  monthlyOutputTokens: z
    .number()
    .int()
    .nonnegative()
    .nullable(),

  requestsPerMonth: z
    .number()
    .int()
    .nonnegative()
    .nullable(),

  cachingEligible: z.boolean().nullable(),

  batchEligible: z.boolean().nullable(),

  inferredFields: z.array(
    z.enum([
      "name",
      "provider",
      "model",
      "monthlyInputTokens",
      "monthlyOutputTokens",
      "requestsPerMonth",
      "cachingEligible",
      "batchEligible",
    ])
  ),

  missingFields: z.array(
    z.enum([
      "name",
      "provider",
      "model",
      "monthlyInputTokens",
      "monthlyOutputTokens",
      "requestsPerMonth",
      "cachingEligible",
      "batchEligible",
    ])
  ),
});

export type WorkloadExtraction = z.infer<
  typeof workloadExtractionSchema
>;