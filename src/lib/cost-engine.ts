
import type { Workload } from "../types/workload";
import { getModelPricing } from "./pricing";

export type CostBreakdown = {
  workloadId: string;
  workloadName: string;
  inputCost: number;
  outputCost: number;
  totalCost: number;
};

export function calculateWorkloadCost(
  workload: Workload
): CostBreakdown {
  const pricing = getModelPricing(workload.provider, workload.model);

  const inputCost =
    (workload.monthlyInputTokens / 1_000_000) *
    pricing.inputPricePerMillion;

  const outputCost =
    (workload.monthlyOutputTokens / 1_000_000) *
    pricing.outputPricePerMillion;

  return {
    workloadId: workload.id,
    workloadName: workload.name,
    inputCost,
    outputCost,
    totalCost: inputCost + outputCost,
  };
}

export function calculateTotalMonthlyCost(workloads: Workload[]) {
  return workloads.reduce(
    (total, workload) =>
      total + calculateWorkloadCost(workload).totalCost,
    0
  );
}

export function calculateCostBreakdowns(workloads: Workload[]) {
  return workloads.map(calculateWorkloadCost);
}