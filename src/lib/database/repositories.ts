import crypto from "node:crypto";
import { ensureDatabaseSchema, getSql, isDatabaseConfigured } from "./client";
import type { PortfolioOptimizationResult } from "../../types/optimization";
import type { Workload } from "../../types/workload";
import type { PublicReportPayload } from "../reports/sanitize";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function normalizeUuid(value?: string | null): string {
  if (value && UUID_REGEX.test(value)) return value;
  return crypto.randomUUID();
}

export async function saveAnalysisSession(options: {
  sessionId?: string | null;
  workloads: Workload[];
  optimization: PortfolioOptimizationResult;
}): Promise<{ persisted: boolean; sessionId: string }> {
  const sessionId = normalizeUuid(options.sessionId);

  if (!isDatabaseConfigured()) {
    return { persisted: false, sessionId };
  }

  await ensureDatabaseSchema();
  const sql = getSql();

  await sql`
    INSERT INTO analysis_sessions (
      id,
      total_baseline_monthly,
      total_optimized_monthly,
      total_monthly_savings,
      workload_count,
      updated_at
    )
    VALUES (
      ${sessionId}::uuid,
      ${options.optimization.baselineMonthlyCost},
      ${options.optimization.optimizedMonthlyCost},
      ${options.optimization.totalMonthlySavings},
      ${options.workloads.length},
      NOW()
    )
    ON CONFLICT (id) DO UPDATE SET
      total_baseline_monthly = EXCLUDED.total_baseline_monthly,
      total_optimized_monthly = EXCLUDED.total_optimized_monthly,
      total_monthly_savings = EXCLUDED.total_monthly_savings,
      workload_count = EXCLUDED.workload_count,
      updated_at = NOW()
  `;

  await sql`DELETE FROM workloads WHERE session_id = ${sessionId}::uuid`;

  for (const w of options.workloads) {
    const workloadId = normalizeUuid(w.id);
    const config = {
      taskType: w.taskType ?? null,
      qualityRequirement: w.qualityRequirement ?? null,
      avgInputTokensPerRequest: w.avgInputTokensPerRequest ?? null,
      avgOutputTokensPerRequest: w.avgOutputTokensPerRequest ?? null,
      useCase: w.useCase ?? null,
      cacheableInputShare: w.cacheableInputShare ?? null,
      cacheHitRate: w.cacheHitRate ?? null,
      batchEligibleShare: w.batchEligibleShare ?? null,
      latencyTolerance: w.latencyTolerance ?? null,
      downgradeApproved: w.downgradeApproved ?? false,
      approvedDowngradeModel: w.approvedDowngradeModel ?? null,
      approvedDowngradeProvider: w.approvedDowngradeProvider ?? null,
      routingEnabled: w.routingEnabled ?? false,
      routingSegments: w.routingSegments ?? null,
      committedUseEligible: w.committedUseEligible ?? true,
      source: w.source ?? "manual",
    };

    await sql`
      INSERT INTO workloads (
        id,
        session_id,
        name,
        provider,
        model,
        monthly_input_tokens,
        monthly_output_tokens,
        requests_per_month,
        caching_eligible,
        batch_eligible,
        config
      )
      VALUES (
        ${workloadId}::uuid,
        ${sessionId}::uuid,
        ${w.name},
        ${w.provider},
        ${w.model},
        ${Math.round(w.monthlyInputTokens)},
        ${Math.round(w.monthlyOutputTokens)},
        ${Math.round(w.requestsPerMonth)},
        ${w.cachingEligible},
        ${w.batchEligible},
        ${JSON.stringify(config)}::jsonb
      )
    `;
  }

  await sql`
    INSERT INTO optimization_results (
      id,
      session_id,
      baseline_monthly,
      optimized_monthly,
      total_savings_monthly,
      strategy_breakdown
    )
    VALUES (
      ${crypto.randomUUID()}::uuid,
      ${sessionId}::uuid,
      ${options.optimization.baselineMonthlyCost},
      ${options.optimization.optimizedMonthlyCost},
      ${options.optimization.totalMonthlySavings},
      ${JSON.stringify(options.optimization.strategyBreakdown)}::jsonb
    )
  `;

  return { persisted: true, sessionId };
}

export async function getAnalysisSession(sessionId: string): Promise<{
  sessionId: string;
  workloads: Workload[];
} | null> {
  if (!isDatabaseConfigured() || !UUID_REGEX.test(sessionId)) {
    return null;
  }

  await ensureDatabaseSchema();
  const sql = getSql();

  const rows = await sql`
    SELECT
      id,
      name,
      provider,
      model,
      monthly_input_tokens,
      monthly_output_tokens,
      requests_per_month,
      caching_eligible,
      batch_eligible,
      config
    FROM workloads
    WHERE session_id = ${sessionId}::uuid
    ORDER BY created_at ASC
  `;

  if (!rows || rows.length === 0) return null;

  const workloads: Workload[] = rows.map((row) => {
    const cfg = (row.config ?? {}) as Record<string, unknown>;
    return {
      id: String(row.id),
      name: String(row.name),
      provider: row.provider as Workload["provider"],
      model: String(row.model),
      monthlyInputTokens: Number(row.monthly_input_tokens),
      monthlyOutputTokens: Number(row.monthly_output_tokens),
      requestsPerMonth: Number(row.requests_per_month),
      cachingEligible: Boolean(row.caching_eligible),
      batchEligible: Boolean(row.batch_eligible),
      taskType: (cfg.taskType as Workload["taskType"]) ?? undefined,
      qualityRequirement:
        (cfg.qualityRequirement as Workload["qualityRequirement"]) ?? undefined,
      avgInputTokensPerRequest:
        typeof cfg.avgInputTokensPerRequest === "number"
          ? cfg.avgInputTokensPerRequest
          : undefined,
      avgOutputTokensPerRequest:
        typeof cfg.avgOutputTokensPerRequest === "number"
          ? cfg.avgOutputTokensPerRequest
          : undefined,
      useCase: (cfg.useCase as Workload["useCase"]) ?? undefined,
      cacheableInputShare:
        typeof cfg.cacheableInputShare === "number"
          ? cfg.cacheableInputShare
          : undefined,
      cacheHitRate:
        typeof cfg.cacheHitRate === "number" ? cfg.cacheHitRate : undefined,
      batchEligibleShare:
        typeof cfg.batchEligibleShare === "number"
          ? cfg.batchEligibleShare
          : undefined,
      latencyTolerance:
        (cfg.latencyTolerance as Workload["latencyTolerance"]) ?? undefined,
      downgradeApproved: Boolean(cfg.downgradeApproved),
      approvedDowngradeModel:
        typeof cfg.approvedDowngradeModel === "string"
          ? cfg.approvedDowngradeModel
          : null,
      approvedDowngradeProvider:
        (cfg.approvedDowngradeProvider as Workload["approvedDowngradeProvider"]) ??
        null,
      routingEnabled: Boolean(cfg.routingEnabled),
      routingSegments: Array.isArray(cfg.routingSegments)
        ? (cfg.routingSegments as Workload["routingSegments"])
        : undefined,
      committedUseEligible:
        cfg.committedUseEligible === undefined
          ? true
          : Boolean(cfg.committedUseEligible),
      source: (cfg.source as Workload["source"]) ?? "manual",
    };
  });

  return { sessionId, workloads };
}

export async function createPublicReportRecord(options: {
  shareId: string;
  sessionId?: string | null;
  payload: PublicReportPayload;
}): Promise<{ id: string; shareId: string; createdAt: string }> {
  await ensureDatabaseSchema();
  const sql = getSql();
  const id = crypto.randomUUID();
  const validSessionId =
    options.sessionId && UUID_REGEX.test(options.sessionId)
      ? options.sessionId
      : null;

  const inserted = await sql`
    INSERT INTO reports (
      id,
      share_id,
      session_id,
      title,
      sanitized_payload,
      pricing_snapshot
    )
    VALUES (
      ${id}::uuid,
      ${options.shareId},
      ${validSessionId}::uuid,
      ${options.payload.title},
      ${JSON.stringify(options.payload)}::jsonb,
      ${JSON.stringify(options.payload.pricingReferences)}::jsonb
    )
    RETURNING id, share_id, created_at
  `;

  return {
    id: String(inserted[0].id),
    shareId: String(inserted[0].share_id),
    createdAt: new Date(String(inserted[0].created_at)).toISOString(),
  };
}

export async function getPublicReportByShareId(shareId: string): Promise<{
  shareId: string;
  payload: PublicReportPayload;
  createdAt: string;
} | null> {
  if (!isDatabaseConfigured()) return null;
  if (!/^[A-Za-z0-9_-]{12,64}$/.test(shareId)) return null;

  await ensureDatabaseSchema();
  const sql = getSql();

  const rows = await sql`
    SELECT share_id, sanitized_payload, created_at
    FROM reports
    WHERE share_id = ${shareId}
    LIMIT 1
  `;

  if (!rows || rows.length === 0) return null;

  return {
    shareId: String(rows[0].share_id),
    payload: rows[0].sanitized_payload as PublicReportPayload,
    createdAt: new Date(String(rows[0].created_at)).toISOString(),
  };
}

export async function createNotificationRequestRecord(options: {
  requestType: "committed_use_contact" | "price_drop_alert" | "report_saved";
  email: string;
  company?: string | null;
  role?: string | null;
  monthlySpendBand?: string | null;
  estimatedMonthlySpend?: number | null;
  estimatedMonthlySavings?: number | null;
  providers: string[];
  notes?: string | null;
}): Promise<{ id: string; createdAt: string }> {
  await ensureDatabaseSchema();
  const sql = getSql();
  const id = crypto.randomUUID();

  const rows = await sql`
    INSERT INTO notification_requests (
      id,
      request_type,
      email,
      company,
      role,
      monthly_spend_band,
      estimated_monthly_spend,
      estimated_monthly_savings,
      providers,
      notes
    )
    VALUES (
      ${id}::uuid,
      ${options.requestType},
      ${options.email},
      ${options.company ?? null},
      ${options.role ?? null},
      ${options.monthlySpendBand ?? null},
      ${options.estimatedMonthlySpend ?? null},
      ${options.estimatedMonthlySavings ?? null},
      ${JSON.stringify(options.providers)}::jsonb,
      ${options.notes ?? null}
    )
    RETURNING id, created_at
  `;

  return {
    id: String(rows[0].id),
    createdAt: new Date(String(rows[0].created_at)).toISOString(),
  };
}

export async function trackAnalyticsEventRecord(options: {
  eventName: string;
  sessionId?: string | null;
  metadata?: Record<string, unknown>;
}): Promise<boolean> {
  if (!isDatabaseConfigured()) return false;
  await ensureDatabaseSchema();
  const sql = getSql();
  const validSessionId =
    options.sessionId && UUID_REGEX.test(options.sessionId)
      ? options.sessionId
      : null;

  await sql`
    INSERT INTO analytics_events (id, event_name, session_id, metadata)
    VALUES (
      ${crypto.randomUUID()}::uuid,
      ${options.eventName},
      ${validSessionId}::uuid,
      ${JSON.stringify(options.metadata ?? {})}::jsonb
    )
  `;

  return true;
}
