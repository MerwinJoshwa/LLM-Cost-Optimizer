import { z } from "zod";

const FIELD_NAMES = [
  "name",
  "provider",
  "model",
  "monthlyInputTokens",
  "monthlyOutputTokens",
  "requestsPerMonth",
  "cachingEligible",
  "batchEligible",
] as const;

export const workloadExtractionSchema = z
  .object({
    name: z.string().trim().min(1).max(120).nullable(),

    provider: z.enum(["OpenAI", "Anthropic", "Google"]).nullable(),

    model: z.string().trim().min(1).max(120).nullable(),

    monthlyInputTokens: z.number().int().nonnegative().nullable(),

    monthlyOutputTokens: z.number().int().nonnegative().nullable(),

    requestsPerMonth: z.number().int().nonnegative().nullable(),

    cachingEligible: z.boolean().nullable(),

    batchEligible: z.boolean().nullable(),

    inferredFields: z.array(z.enum(FIELD_NAMES)),

    missingFields: z.array(z.enum(FIELD_NAMES)),
  })
  .strict();

export type WorkloadExtraction = z.infer<typeof workloadExtractionSchema>;
