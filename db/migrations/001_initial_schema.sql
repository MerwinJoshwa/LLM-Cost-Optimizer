-- Meterline PostgreSQL Schema (Neon compatible)
-- Migration 001: Initial tables for sessions, workloads, optimization results, public reports, notifications, and privacy-safe analytics.

CREATE TABLE IF NOT EXISTS analysis_sessions (
  id UUID PRIMARY KEY,
  total_baseline_monthly NUMERIC(14, 6) NOT NULL DEFAULT 0,
  total_optimized_monthly NUMERIC(14, 6) NOT NULL DEFAULT 0,
  total_monthly_savings NUMERIC(14, 6) NOT NULL DEFAULT 0,
  workload_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS workloads (
  id UUID PRIMARY KEY,
  session_id UUID NOT NULL REFERENCES analysis_sessions(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  provider TEXT NOT NULL,
  model TEXT NOT NULL,
  monthly_input_tokens BIGINT NOT NULL,
  monthly_output_tokens BIGINT NOT NULL,
  requests_per_month BIGINT NOT NULL,
  caching_eligible BOOLEAN NOT NULL DEFAULT FALSE,
  batch_eligible BOOLEAN NOT NULL DEFAULT FALSE,
  config JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_workloads_session_id ON workloads(session_id);

CREATE TABLE IF NOT EXISTS optimization_results (
  id UUID PRIMARY KEY,
  session_id UUID NOT NULL REFERENCES analysis_sessions(id) ON DELETE CASCADE,
  baseline_monthly NUMERIC(14, 6) NOT NULL,
  optimized_monthly NUMERIC(14, 6) NOT NULL,
  total_savings_monthly NUMERIC(14, 6) NOT NULL,
  strategy_breakdown JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_optimization_results_session_id ON optimization_results(session_id);

CREATE TABLE IF NOT EXISTS reports (
  id UUID PRIMARY KEY,
  share_id TEXT NOT NULL UNIQUE,
  session_id UUID REFERENCES analysis_sessions(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  sanitized_payload JSONB NOT NULL,
  pricing_snapshot JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_reports_share_id ON reports(share_id);

CREATE TABLE IF NOT EXISTS notification_requests (
  id UUID PRIMARY KEY,
  request_type TEXT NOT NULL CHECK (request_type IN ('committed_use_contact', 'price_drop_alert', 'report_saved')),
  email TEXT NOT NULL,
  company TEXT,
  role TEXT,
  monthly_spend_band TEXT,
  estimated_monthly_spend NUMERIC(14, 2),
  estimated_monthly_savings NUMERIC(14, 2),
  providers JSONB NOT NULL DEFAULT '[]'::jsonb,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notification_requests_type_created ON notification_requests(request_type, created_at DESC);

CREATE TABLE IF NOT EXISTS analytics_events (
  id UUID PRIMARY KEY,
  event_name TEXT NOT NULL,
  session_id UUID,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_analytics_events_name_created ON analytics_events(event_name, created_at DESC);
