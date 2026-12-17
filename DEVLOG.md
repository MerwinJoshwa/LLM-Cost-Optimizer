# Developer Log (`DEVLOG.md`)

A chronological technical engineering log covering implementation decisions, bugs resolved, and milestones across the 6-day Meterline build.

---

## 2026-12-12 — Day 1: Core Domain Types, Pricing Lookup & Baseline Engine
- Initialized the Next.js + TypeScript application and defined core `Workload` and `ModelPricing` types (`src/types/workload.ts`, `src/types/pricing.ts`).
- Separated verified per-million token rate data (`src/data/model-pricing.ts`) from deterministic calculation logic (`src/lib/pricing.ts`, `src/lib/cost-engine.ts`).
- Added Zod input validation (`src/lib/workload-validation.ts`) so invalid token counts or unsupported models fail fast before entering state.

## 2026-12-13 — Day 2: Workload Management UI & Initial Test Coverage
- Built interactive workload creation, editing, deletion, and browser `localStorage` persistence (`src/components/optimizer-dashboard.tsx`).
- Added automated Vitest unit tests (`src/lib/cost-engine.test.ts`) verifying baseline input, output, total, empty-portfolio, and multi-workload aggregation calculations.

## 2026-12-14 — Day 3: Server-Side Gemini Intake & Atomic `$5/day` Budget Guard
- Implemented `POST /api/extract-workload` using `@google/genai` with `temperature: 0` and structured JSON output.
- Authored `WORKLOAD_EXTRACTION_PROMPT` (`src/lib/ai/prompts.ts`) and Zod validation (`src/lib/ai/workload-extraction-schema.ts`) to separate extracted, inferred (`inferredFields`), and unknown (`missingFields`) parameters.
- Built an atomic Upstash Redis Lua script (`src/lib/ai/daily-budget.ts`) reserving `$0.05` per extraction against a `$5.00` UTC daily ceiling across serverless instances.

## 2026-12-15 — Day 4: Deterministic 5-Lever Optimization Pipeline & Security Hardening
- Built modular sequential optimization strategies (`src/lib/optimization/`): approval-gated model downgrade (`downgrade.ts`), prompt caching with minimum prefix enforcement (`prompt-caching.ts`), batch processing with anti-stacking rules (`batch-processing.ts`), smart routing (`smart-routing.ts`), and 20% Meterline committed-use (`committed-use.ts`).
- Hardened `/api/extract-workload` with per-IP rate limiting (`src/lib/security/rate-limit.ts`), `idempotencyKey` retry deduplication, and token usage reconciliation.
- Resolved Windows Smart App Control native addon restrictions on Vitest by overriding `rollup` with `@rollup/wasm-node`, expanding tests to verify non-double-counting and Redis failure modes.

## 2026-12-16 — Day 5: Six Providers, Neon PostgreSQL, Resend Email, Dynamic OG & Light SaaS UI
- Expanded catalog and `MODEL_TIERS.md` to six verified providers (`OpenAI`, `Anthropic`, `Google`, `Mistral`, `DeepSeek`, `Groq`) across smallest, mid-tier, and flagship models, adding task-type and quality-requirement filtering plus **Top 3 Model Options** comparisons.
- Upgraded plain-English intake to multi-line `workloads[]` extraction and per-request token inputs.
- Implemented Neon PostgreSQL persistence (`db/migrations/001_initial_schema.sql`, `src/lib/database/`), PII-stripped public shareable reports (`/reports/[shareId]`, `src/lib/reports/sanitize.ts`), Resend transactional report emails (`src/lib/email/resend.ts`), and dynamic `next/og` Open Graph savings cards (`app/reports/[shareId]/opengraph-image.tsx`).
- Built the warm-white/charcoal light B2B SaaS UI across `/`, `/analyze`, `/dashboard`, and `/reports/[shareId]`, plus `.github/workflows/ci.yml` and full documentation.

## 2026-12-17 — Day 6: Production Fixes, Vercel Deployment & Verification
- Diagnosed and fixed two live issues discovered during end-to-end testing:
  1. Distinguished Redis store/permission failures (`503`) from genuine rate-limit exceedances (`429`) in `src/lib/security/rate-limit.ts` and `src/lib/ai/extract-workload-handler.ts`, and confirmed Upstash requires the standard read/write REST token.
  2. Added a resilient Gemini model fallback chain (`gemini-3.5-flash-lite` -> `gemini-3.1-flash-lite` -> `gemini-3.8-flash`) with a 15s timeout in `extract-workload-handler.ts` after observing `503` high-demand spikes on `gemini-3.8-flash`.
  3. Fixed responsive split-screen navbar spacing in `src/components/layout/site-header.tsx`.
- Deployed live to Vercel at `https://llm-cost-optimizer-one.vercel.app/`, documented discovery scenarios in `CUSTOMER_CONVERSATIONS.md`, and verified `tsc`, `eslint`, `vitest` (23/23 passing), and `next build`.
