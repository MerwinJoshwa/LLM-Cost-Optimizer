import { z } from "zod";
import {
  PROVIDER_ENUM,
  QUALITY_REQUIREMENT_ENUM,
  TASK_TYPE_ENUM,
} from "../workload-validation";

const FIELD_NAMES = [
  "name",
  "provider",
  "model",
  "monthlyInputTokens",
  "monthlyOutputTokens",
  "requestsPerMonth",
  "cachingEligible",
  "batchEligible",
  "taskType",
  "qualityRequirement",
  "cacheableInputShare",
  "batchEligibleShare",
] as const;

export const workloadExtractionSchema = z
  .object({
    name: z.string().trim().min(1).max(120).nullable(),

    provider: PROVIDER_ENUM.nullable(),

    model: z.string().trim().min(1).max(120).nullable(),

    monthlyInputTokens: z.number().int().nonnegative().nullable(),

    monthlyOutputTokens: z.number().int().nonnegative().nullable(),

    requestsPerMonth: z.number().int().nonnegative().nullable(),

    cachingEligible: z.boolean().nullable(),

    batchEligible: z.boolean().nullable(),

    taskType: TASK_TYPE_ENUM.nullable().optional(),

    qualityRequirement: QUALITY_REQUIREMENT_ENUM.nullable().optional(),

    cacheableInputShare: z.number().min(0).max(1).nullable().optional(),

    batchEligibleShare: z.number().min(0).max(1).nullable().optional(),

    inferredFields: z.array(z.enum(FIELD_NAMES)),

    missingFields: z.array(z.enum(FIELD_NAMES)),
  })
  .strict();

export const multiWorkloadExtractionSchema = z
  .object({
    workloads: z.array(workloadExtractionSchema).min(1).max(10),
  })
  .strict();

export type WorkloadExtraction = z.infer<typeof workloadExtractionSchema>;
export type MultiWorkloadExtraction = z.infer<
  typeof multiWorkloadExtractionSchema
>;
