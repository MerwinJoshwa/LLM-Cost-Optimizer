import type { Workload } from "../types/workload";

export const WORKLOADS_STORAGE_KEY = "meterline-workloads";
export const SESSION_STORAGE_KEY = "meterline-session-id";

export const SAMPLE_PRESET_WORKLOADS: Workload[] = [
  {
    id: "sample-support-01",
    name: "Customer Support Triage & Drafts",
    provider: "OpenAI",
    model: "gpt-4.1",
    monthlyInputTokens: 60_000_000,
    monthlyOutputTokens: 15_000_000,
    requestsPerMonth: 25_000,
    cachingEligible: true,
    batchEligible: false,
    useCase: "support",
    cacheableInputShare: 0.7,
    cacheHitRate: 0.85,
    latencyTolerance: "realtime",
    downgradeApproved: false,
    routingEnabled: true,
    committedUseEligible: true,
    source: "manual",
  },
  {
    id: "sample-docs-02",
    name: "Nightly Contract & PDF Extraction",
    provider: "Anthropic",
    model: "claude-sonnet-5-5",
    monthlyInputTokens: 90_000_000,
    monthlyOutputTokens: 18_000_000,
    requestsPerMonth: 30_000,
    cachingEligible: true,
    batchEligible: true,
    useCase: "extraction",
    cacheableInputShare: 0.6,
    cacheHitRate: 0.8,
    batchEligibleShare: 1.0,
    latencyTolerance: "flexible_24h",
    downgradeApproved: true,
    approvedDowngradeModel: "claude-haiku-5-5",
    routingEnabled: false,
    committedUseEligible: true,
    source: "manual",
  },
];

export function loadStoredWorkloads(): Workload[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(WORKLOADS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Workload[]) : [];
  } catch {
    return [];
  }
}

export function saveStoredWorkloads(workloads: Workload[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(WORKLOADS_STORAGE_KEY, JSON.stringify(workloads));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadStoredSessionId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(SESSION_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function saveStoredSessionId(sessionId: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(SESSION_STORAGE_KEY, sessionId);
  } catch {
    // Ignore storage quota errors
  }
}
