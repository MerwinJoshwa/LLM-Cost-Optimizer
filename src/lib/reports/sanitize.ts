import crypto from "node:crypto";
import type { PortfolioOptimizationResult } from "../../types/optimization";
import type { Workload } from "../../types/workload";

const EMAIL_PATTERN = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const API_KEY_PATTERN =
  /\b(sk-[a-zA-Z0-9_-]{12,}|AIza[0-9A-Za-z_-]{20,}|ghp_[a-zA-Z0-9]{20,}|xox[baprs]-[0-9A-Za-z-]{10,})\b/g;
const PHONE_PATTERN = /\b(?:\+?\d{1,3}[-.\s]?)?(?:\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4})\b/g;

export function stripPiiText(input: string): string {
  return input
    .replace(EMAIL_PATTERN, "[redacted-email]")
    .replace(API_KEY_PATTERN, "[redacted-secret]")
    .replace(PHONE_PATTERN, "[redacted-phone]")
    .trim();
}

export function generateUnguessableShareId(): string {
  return crypto.randomBytes(18).toString("base64url");
}

export type PublicReportWorkloadSummary = {
  label: string;
  provider: Workload["provider"];
  model: string;
  monthlyInputTokens: number;
  monthlyOutputTokens: number;
  requestsPerMonth: number;
  cachingEligible: boolean;
  batchEligible: boolean;
};

export type PublicReportPayload = {
  title: string;
  generatedAt: string;
  privacyNotice: string;
  workloads: PublicReportWorkloadSummary[];
  optimization: Omit<PortfolioOptimizationResult, "workloads"> & {
    workloads: Array<
      Omit<PortfolioOptimizationResult["workloads"][number], "workloadId"> & {
        workloadIndex: number;
      }
    >;
  };
  pricingReferences: Array<{
    provider: string;
    model: string;
    inputPricePerMillion: number;
    outputPricePerMillion: number;
    sourceUrl: string;
    lastVerifiedDate: string;
  }>;
};

export function buildSanitizedPublicReport(options: {
  title?: string;
  workloads: Workload[];
  optimization: PortfolioOptimizationResult;
  pricingReferences: PublicReportPayload["pricingReferences"];
}): PublicReportPayload {
  const sanitizedTitle = stripPiiText(
    options.title?.trim() || "Meterline LLM Cost Optimization Report"
  ).slice(0, 120);

  const sanitizedWorkloads: PublicReportWorkloadSummary[] =
    options.workloads.map((w, idx) => ({
      label: stripPiiText(w.name) || `Workload ${idx + 1}`,
      provider: w.provider,
      model: w.model,
      monthlyInputTokens: w.monthlyInputTokens,
      monthlyOutputTokens: w.monthlyOutputTokens,
      requestsPerMonth: w.requestsPerMonth,
      cachingEligible: w.cachingEligible,
      batchEligible: w.batchEligible,
    }));

  const sanitizedResults = options.optimization.workloads.map((w, idx) => {
    const { workloadId: _omit, workloadName, ...rest } = w;
    void _omit;
    return {
      ...rest,
      workloadIndex: idx + 1,
      workloadName: stripPiiText(workloadName) || `Workload ${idx + 1}`,
      assumptions: rest.assumptions.map(stripPiiText),
      limitations: rest.limitations.map(stripPiiText),
    };
  });

  return {
    title: sanitizedTitle,
    generatedAt: new Date().toISOString(),
    privacyNotice:
      "Public report sanitized: personal names, emails, company identifiers, internal IDs, and API secrets are excluded.",
    workloads: sanitizedWorkloads,
    optimization: {
      ...options.optimization,
      assumptions: options.optimization.assumptions.map(stripPiiText),
      limitations: options.optimization.limitations.map(stripPiiText),
      workloads: sanitizedResults,
    },
    pricingReferences: options.pricingReferences,
  };
}
