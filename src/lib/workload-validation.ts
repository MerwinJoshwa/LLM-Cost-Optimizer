
import { z } from "zod";

export const workloadSchema = z.object({
  name: z.string().trim().min(2, "Name must contain at least 2 characters"),
  provider: z.enum(["OpenAI", "Anthropic", "Google"]),
  model: z.string().min(1, "Select a model"),
  monthlyInputTokens: z.number().positive("Input tokens must be greater than zero"),
  monthlyOutputTokens: z.number().nonnegative("Output tokens cannot be negative"),
  requestsPerMonth: z.number().positive("Requests must be greater than zero"),
  cachingEligible: z.boolean(),
  batchEligible: z.boolean(),
});

export type WorkloadInput = z.infer<typeof workloadSchema>;