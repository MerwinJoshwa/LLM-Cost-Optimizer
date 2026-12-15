import type { Workload } from "../types/workload";
import { getModelPricing } from "./pricing";

export type CostBreakdown = {
  workloadId: string;
  workloadName: string;
  provider: Workload["provider"];
  model: string;
  inputCost: number;
  outputCost: number;
  totalCost: number;
  annualizedCost: number;
  averageCostPerRequest: number;
  inputPricePerMillion: number;
  outputPricePerMillion: number;
};

export function roundUsd(value: number, decimals = 6): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

function validateWorkloadNumbers(workload: Workload) {
  if (
    !Number.isFinite(workload.monthlyInputTokens) ||
    workload.monthlyInputTokens < 0
  ) {
    throw new Error("Monthly input tokens must be a finite non-negative number.");
  }
  if (
    !Number.isFinite(workload.monthlyOutputTokens) ||
    workload.monthlyOutputTokens < 0
  ) {
    throw new Error("Monthly output tokens must be a finite non-negative number.");
  }
  if (
    !Number.isFinite(workload.requestsPerMonth) ||
    workload.requestsPerMonth <= 0
  ) {
    throw new Error("Requests per month must be greater than zero.");
  }
}

export function calculateWorkloadCost(workload: Workload): CostBreakdown {
  validateWorkloadNumbers(workload);
  const pricing = getModelPricing(workload.provider, workload.model);

  const inputCost = roundUsd(
    (workload.monthlyInputTokens / 1_000_000) * pricing.inputPricePerMillion
  );

  const outputCost = roundUsd(
    (workload.monthlyOutputTokens / 1_000_000) * pricing.outputPricePerMillion
  );

  const totalCost = roundUsd(inputCost + outputCost);

  return {
    workloadId: workload.id,
    workloadName: workload.name,
    provider: workload.provider,
    model: pricing.model,
    inputCost,
    outputCost,
    totalCost,
    annualizedCost: roundUsd(totalCost * 12),
    averageCostPerRequest: roundUsd(totalCost / workload.requestsPerMonth, 8),
    inputPricePerMillion: pricing.inputPricePerMillion,
    outputPricePerMillion: pricing.outputPricePerMillion,
  };
}

export function calculateTotalMonthlyCost(workloads: Workload[]): number {
  return roundUsd(
    workloads.reduce(
      (total, workload) => total + calculateWorkloadCost(workload).totalCost,
      0
    )
  );
}

export function calculateCostBreakdowns(workloads: Workload[]): CostBreakdown[] {
  return workloads.map(calculateWorkloadCost);
}
