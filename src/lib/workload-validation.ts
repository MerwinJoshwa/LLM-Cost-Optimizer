import { z } from "zod";
import { findModelPricing } from "./pricing";
import type { Provider } from "../types/workload";

export const PROVIDER_ENUM = z.enum([
  "OpenAI",
  "Anthropic",
  "Google",
  "Mistral",
  "DeepSeek",
  "Groq",
]);

export const TASK_TYPE_ENUM = z.enum([
  "chat",
  "classification_extraction",
  "summarisation",
  "code_generation",
  "rag_qa",
  "agentic_multi_step",
]);

export const QUALITY_REQUIREMENT_ENUM = z.enum([
  "must_stay_frontier",
  "good_enough",
  "cheapest_that_works",
]);

export const routingSegmentSchema = z.object({
  tier: z.enum(["simple", "standard", "complex"]),
  label: z.string().trim().min(1).max(60),
  share: z.number().min(0).max(1),
  provider: PROVIDER_ENUM,
  model: z.string().min(1),
});

export const workloadSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Workload name must contain at least 2 characters")
      .max(120, "Workload name must be 120 characters or fewer"),
    provider: PROVIDER_ENUM,
    model: z.string().trim().min(1, "Select a model"),
    monthlyInputTokens: z
      .number()
      .finite("Input tokens must be a valid number")
      .positive("Input tokens must be greater than zero"),
    monthlyOutputTokens: z
      .number()
      .finite("Output tokens must be a valid number")
      .nonnegative("Output tokens cannot be negative"),
    requestsPerMonth: z
      .number()
      .finite("Requests must be a valid number")
      .positive("Requests must be greater than zero"),
    cachingEligible: z.boolean(),
    batchEligible: z.boolean(),
    taskType: TASK_TYPE_ENUM.optional(),
    qualityRequirement: QUALITY_REQUIREMENT_ENUM.optional(),
    avgInputTokensPerRequest: z.number().nonnegative().optional(),
    avgOutputTokensPerRequest: z.number().nonnegative().optional(),
    useCase: z
      .enum([
        "support",
        "extraction",
        "coding",
        "classification",
        "reasoning",
        "summarization",
        "general",
      ])
      .optional(),
    cacheableInputShare: z.number().min(0).max(1).optional(),
    cacheHitRate: z.number().min(0).max(1).optional(),
    batchEligibleShare: z.number().min(0).max(1).optional(),
    latencyTolerance: z.enum(["realtime", "flexible_24h"]).optional(),
    downgradeApproved: z.boolean().optional(),
    approvedDowngradeModel: z.string().nullable().optional(),
    approvedDowngradeProvider: PROVIDER_ENUM.nullable().optional(),
    routingEnabled: z.boolean().optional(),
    routingSegments: z.array(routingSegmentSchema).optional(),
    committedUseEligible: z.boolean().optional(),
    source: z.enum(["manual", "ai-extracted", "ai-edited"]).optional(),
  })
  .superRefine((val, ctx) => {
    const pricing = findModelPricing(val.provider as Provider, val.model);
    if (!pricing) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["model"],
        message: `Verified pricing is unavailable for ${val.provider} ${val.model}`,
      });
    }

    if (
      val.routingEnabled &&
      val.routingSegments &&
      val.routingSegments.length > 0
    ) {
      const sum = val.routingSegments.reduce((acc, s) => acc + s.share, 0);
      if (Math.abs(sum - 1) > 0.01) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["routingSegments"],
          message: "Smart routing segment shares must total 100%.",
        });
      }
      for (const seg of val.routingSegments) {
        if (!findModelPricing(seg.provider, seg.model)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["routingSegments"],
            message: `Verified pricing is unavailable for routing model ${seg.provider} ${seg.model}.`,
          });
        }
      }
    }
  });

export type WorkloadInput = z.infer<typeof workloadSchema>;
