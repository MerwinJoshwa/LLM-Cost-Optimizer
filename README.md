# Meterline — LLM Cost Optimizer

**Understand your AI spending. Optimize every token.**

Meterline is an LLM FinOps calculator and optimization platform built for technical founders, engineering leads, and platform teams spending on production LLM APIs. Visitors describe their workloads in plain English (or enter them manually across six verified providers) with no login wall, receive a deterministic cost and strategy breakdown with explicit assumptions, and publish a PII-stripped public report URL backed by PostgreSQL, transactional email delivery, and a dynamic Open Graph savings card.

- **Live Deployed URL:** https://llm-cost-optimizer-one.vercel.app/
- **Demo Video:** _Add 2–3 minute walkthrough video link here_
- **Screenshots:** _Add screenshots of Landing, Workload Analyzer / Top-3 Model Comparison, and Public Shareable Report + OG Card_

---

## Core Features

- **No-Login Workload Analysis (`/analyze`):** Analyze single or multi-line LLM workloads immediately without creating an account; browser `localStorage` preserves drafts across reloads and syncs to Neon PostgreSQL when configured.
- **Plain-English Multi-Line Intake (`/api/extract-workload`):** Server-side Gemini extraction turns natural-language descriptions into one or more structured workload lines validated with Zod `.strict()`. Unknown fields remain `null`, inferred fields are explicitly badged, and all values are editable before any cost calculation runs. Manual entry acts as a full fallback if AI extraction is unavailable or budget-capped.
- **Verified Six-Provider Pricing Catalog:** Covers **OpenAI**, **Anthropic**, **Google**, **Mistral**, **DeepSeek**, and **Groq** (hosted open-weight Llama models) with smallest, mid-tier, and flagship tiers, prompt caching minimums, and batch API rules ([PRICING_SOURCES.md](./PRICING_SOURCES.md)).
- **Deterministic Optimization Pipeline (`src/lib/optimization/`):** Evaluates five levers in strict sequential order to prevent double-counting:
  1. **Model Downgrade** — matches `(taskType, qualityRequirement)` against verified model tiers and requires explicit user approval before counting savings.
  2. **Prompt Caching** — splits input tokens into uncached, cache-write, and cache-read buckets while enforcing provider minimum prefix lengths (e.g., 1,024 tokens OpenAI, 512 Claude 5.5, 2,048 Gemini 2.5).
  3. **Batch Processing** — applies async batch rates only to the 24h-tolerant volume share and blocks illegal Cache+Batch stacking on OpenAI, Mistral, DeepSeek, and Groq.
  4. **Smart Routing** — prices `simple`, `standard`, and `complex` traffic segments independently against post-cache/post-batch spend.
  5. **Meterline Committed-Use Pricing** — applies the flat 20% reduction strictly to remaining post-optimization eligible spend.
- **Top-3 Model Comparison & Cost Dashboard (`/dashboard`):** Surfaces the top three qualifying models per workload line with price, quality tier, and migration trade-offs, alongside portfolio spend breakdowns by provider, model, workload, and input vs. output tokens.
- **Privacy-Safe Shareable Reports & Lead Capture (`/reports/[shareId]`):** Generates unguessable 144-bit share IDs, strips emails, company names, roles, phone numbers, internal UUIDs, and API secrets from public snapshots, renders a dynamic PNG Open Graph savings card (`opengraph-image.tsx`), optionally emails the report link via Resend, and adapts CTAs honestly for high savings (`>$1,000/mo`) vs. already-optimal workloads (`<$50/mo`).
- **Shared `$5/day` AI Budget Guard:** Atomic Upstash Redis Lua script reserves `$0.05` per extraction against a `$5.00` UTC daily cap across instances, deduplicates retries via `idempotencyKey`, reconciles actual token usage, and fails closed if Redis is unavailable.

---

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local` and provide your keys:

```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite

UPSTASH_REDIS_REST_URL=https://your-redis-instance.upstash.io
UPSTASH_REDIS_REST_TOKEN=your_upstash_redis_rest_token

DATABASE_URL=postgresql://user:password@ep-your-project.region.aws.neon.tech/neondb?sslmode=require

RESEND_API_KEY=re_your_resend_api_key
RESEND_FROM_EMAIL=Meterline <onboarding@resend.dev>
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

- `GEMINI_API_KEY`, `UPSTASH_REDIS_REST_URL`, and `UPSTASH_REDIS_REST_TOKEN` enable plain-English AI intake and the shared `$5/day` cap (manual entry works without them).
- `DATABASE_URL` enables Neon PostgreSQL persistence, public shareable reports, lead capture, and analytics. Run `db/migrations/001_initial_schema.sql` in Neon SQL Editor or let runtime schema bootstrap create tables automatically.
- `RESEND_API_KEY` enables transactional email delivery of saved report links.

### 3. Run Locally & Verify

```bash
npm run dev
npx tsc --noEmit
npm run lint
npm test
npm run build
```

### 4. Deploy to Vercel

1. Push the repository to GitHub (`main` branch runs `.github/workflows/ci.yml`).
2. Import the repository in Vercel and configure all environment variables from `.env.example` under **Project Settings -> Environment Variables**.
3. Deploy and verify `/api/health` returns `"status": "ok"`, `"aiExtractionConfigured": true`, and `"databaseConfigured": true`.

---

## Decisions

1. **AI Strictly for Intake, Deterministic TypeScript for All Financial Math:** Asking an LLM to calculate token costs or optimization savings causes arithmetic drift and hallucinated discounts. Restricting Gemini to Zod `.strict()` JSON extraction (`temperature: 0`) while implementing all rate-card math in pure TypeScript keeps every dollar auditable and unit-testable.
2. **Sequential Strategy Ordering with Explicit Anti-Stacking Rules:** Summing independent discounts (e.g., 75% caching + 50% batch + 60% routing) produces impossible savings above 100%. Evaluating `Downgrade -> Caching -> Batch -> Smart Routing -> 20% Committed-Use` sequentially—and prohibiting Batch+Cache stacking where providers disallow it—ensures total savings always reconcile cleanly (`baseline - sum(appliedSavings) === finalOptimizedCost`).
3. **Approval-Gated Quality Levers and Top-3 Alternatives:** Model downgrades and traffic routing alter latency and output quality. Meterline keeps downgrade and routing savings excluded from applied totals until explicitly approved by the user, while showing the top three qualifying models per workload with explicit trade-offs.
4. **Fail-Closed Atomic Upstash Redis Budget Guard Over In-Memory Counters:** Serverless Next.js routes run across isolated, ephemeral instances where in-memory counters leak spend. Reserving `$0.05` atomically in Upstash Redis via Lua before calling Gemini—paired with `idempotencyKey` deduplication and usage reconciliation—enforces the `$5/day` UTC ceiling globally.
5. **Lightweight SVG/HTML Charts and System Font Stack Over Heavy Client Bundles:** Skipping heavy charting libraries and network-bound `next/font/google` fetches keeps client-side JavaScript minimal for mobile Lighthouse scores, ensures compatibility with React 19 + Next.js 16 Cache Components, and avoids offline/CI build failures.

---

## API Routes Overview

| Route | Method | Purpose |
| :--- | :--- | :--- |
| `/api/extract-workload` | `POST` | Server-side Gemini multi-line extraction with IP rate limit, `$5/day` Redis guard, and Zod `.strict()` validation |
| `/api/analyze` | `POST` | Validates workloads and runs deterministic `optimizePortfolio()`, persisting session state to Postgres if configured |
| `/api/sessions/[sessionId]` | `GET` | Restores saved workloads for an anonymous session |
| `/api/reports` | `POST` | Generates PII-stripped public report snapshot, persists to `reports`, and optionally emails link via Resend |
| `/api/reports/[shareId]` | `GET` | Fetches sanitized public report snapshot |
| `/api/notifications` | `POST` | Captures committed-use inquiries (`>$1k/mo`) and price-drop alerts (`<$50/mo`) |
| `/api/analytics` | `POST` | Records privacy-safe funnel events without PII |
| `/api/health` | `GET` | Reports pricing catalog count and configuration status without exposing secrets |

---

## Documentation Index

- [ARCHITECTURE.md](./ARCHITECTURE.md) — System diagrams, data flow, stack choices, security controls, and 10k reports/day scaling plan
- [PRICING_SOURCES.md](./PRICING_SOURCES.md) — Verified per-1M token rate cards and official URLs across all 6 providers
- [MODEL_TIERS.md](./MODEL_TIERS.md) — Task-type quality tiers, benchmark citations, and judgment notes
- [PROMPTS.md](./PROMPTS.md) — Verbatim extraction prompt, Zod/JSON schema, and iteration lessons
- [TESTS.md](./TESTS.md) — Vitest test inventory (23 tests across 4 files) and verification results
- [DEVLOG.md](./DEVLOG.md) — Chronological technical developer log
- [BUILD_LOG.md](./BUILD_LOG.md) — Daily assignment build log
- [RETRO.md](./RETRO.md) — Engineering retrospective Q&A and self-ratings
- [GTM.md](./GTM.md) — Target buyer, trigger moment, zero-budget launch plan, and unique distribution wedge
- [UNIT_ECONOMICS.md](./UNIT_ECONOMICS.md) — LTV, CAC, funnel conversion math, and $1M ARR model
- [METRICS.md](./METRICS.md) — North Star metric, input drivers, instrumentation, and pivot threshold
- [CUSTOMER_CONVERSATIONS.md](./CUSTOMER_CONVERSATIONS.md) — Structured notes from customer discovery interviews
- [LANDING_COPY.md](./LANDING_COPY.md) — Hero copy, mocked social proof block, and 5 real FAQs
