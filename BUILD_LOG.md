# Build Log

## Day 1 — 2026-12-12
**Hours worked:** 5
**Shipped today:** Initialized the Next.js + TypeScript repository, defined core `Workload` and `ModelPricing` types (`src/types/`), built the pricing lookup helper (`src/lib/pricing.ts`) and deterministic baseline cost engine (`src/lib/cost-engine.ts`), and added Zod workload input validation (`src/lib/workload-validation.ts`).
**Learned:** Isolating pricing rate cards from calculation functions keeps financial formulas pure, readable, and easy to audit when provider prices change.
**Stuck on:** Deciding whether to model intake from monthly token totals or average tokens per request; started with monthly token totals in the core engine so aggregation across workloads stayed uniform.
**Tomorrow:** Build the interactive workload management UI with browser persistence and add automated Vitest tests for the cost engine.

## Day 2 — 2026-12-13
**Hours worked:** 5
**Shipped today:** Built workload creation, editing, deletion, and browser `localStorage` persistence in `src/components/optimizer-dashboard.tsx`, wrote automated Vitest unit tests (`src/lib/cost-engine.test.ts`) covering input, output, total, and multi-workload aggregation, and documented initial architecture and progress.
**Learned:** Writing explicit assertions for zero-workload states and missing pricing ensures the engine fails fast instead of displaying misleading `$0` or `NaN` estimates.
**Stuck on:** Keeping client form state synchronized with `localStorage` cleanly without hydration mismatches on initial render.
**Tomorrow:** Add server-side Gemini plain-English workload extraction with strict Zod output validation and shared daily AI spend protection.

## Day 3 — 2026-12-14
**Hours worked:** 6
**Shipped today:** Implemented `/api/extract-workload` using `@google/genai` with `temperature: 0` and structured JSON schema output, added `WORKLOAD_EXTRACTION_PROMPT` (`src/lib/ai/prompts.ts`) and Zod extraction validation (`src/lib/ai/workload-extraction-schema.ts`), and built the atomic `$5/day` UTC budget reservation guard using Upstash Redis Lua scripts (`src/lib/ai/daily-budget.ts`).
**Learned:** Reserving conservative spend in Redis *before* invoking Gemini and failing closed on store errors prevents concurrent requests from exceeding the daily cap across stateless serverless instances.
**Stuck on:** Designing the extraction schema so Gemini distinguishes derived/inferred fields (`inferredFields`) and unknown fields (`missingFields`) without fabricating token counts.
**Tomorrow:** Verify official provider pricing, build the 5-lever deterministic optimization pipeline, and harden rate limiting and retry deduplication.

## Day 4 — 2026-12-15
**Hours worked:** 7
**Shipped today:** Verified official OpenAI, Anthropic, and Google pricing (`PRICING_SOURCES.md`, `MODEL_TIERS.md`); implemented the sequential 5-strategy deterministic optimization engine (`downgrade.ts`, `prompt-caching.ts`, `batch-processing.ts`, `smart-routing.ts`, `committed-use.ts`, `engine.ts`) with strict anti-double-counting and OpenAI Batch+Cache conflict rules; hardened `/api/extract-workload` with per-IP rate limiting (`src/lib/security/rate-limit.ts`), retry `idempotencyKey` deduplication, and token usage reconciliation; and expanded Vitest suites.
**Learned:** Provider caching and batch rules interact asymmetrically—Anthropic allows stacking Batch API with prompt caching while OpenAI treats them as mutually exclusive tracks, so the engine must compare both rather than multiplying discounts blindly.
**Stuck on:** Configuring Vitest on Windows where native `.node` addons are restricted; resolved cleanly by pinning `@rollup/wasm-node` in `package.json` overrides so tests run identically locally and in Linux CI.
**Tomorrow:** Build Neon PostgreSQL persistence, PII-safe public shareable reports, the light-themed B2B SaaS UI, and expand coverage to six LLM providers.

## Day 5 — 2026-12-16
**Hours worked:** 8
**Shipped today:** Built Neon PostgreSQL persistence (`db/migrations/001_initial_schema.sql`, `src/lib/database/`), PII-stripped public report sharing (`/reports/[shareId]`, `src/lib/reports/sanitize.ts`), and the light-themed B2B SaaS UI (`/`, `/analyze`, `/dashboard`, `StrategyWorkbench`, `CostAnalysisDashboard`, custom SVG/HTML waterfall & breakdown charts). Expanded the verified catalog to **six providers** (`OpenAI`, `Anthropic`, `Google`, `Mistral`, `DeepSeek`, `Groq`) with smallest/mid/flagship tiers, added task-type and quality-requirement filtering (`must_stay_frontier`, `good_enough`, `cheapest_that_works`), added **Top 3 Model Options** comparisons per workload, upgraded Gemini intake to multi-line `workloads[]` extraction, added optional `role` and `monthlySpendBand` lead capture, integrated **Resend** transactional report emails (`src/lib/email/resend.ts`), added dynamic `next/og` Open Graph savings images (`app/reports/[shareId]/opengraph-image.tsx`), configured `.github/workflows/ci.yml`, verified 23 passing Vitest tests, and finalized `README.md`, `ARCHITECTURE.md`, and entrepreneurial/product docs.
**Learned:** Next.js 16 `cacheComponents` requires wrapping root layout navigation components that call `usePathname()` inside `<Suspense>` so dynamic routes like `/reports/[shareId]` prerender cleanly, and `next/og` `ImageResponse` pairs directly with dynamic route params for rich social previews.
**Stuck on:** Coordinating live cloud credentials (`DATABASE_URL`, `RESEND_API_KEY`) and scheduling live customer discovery calls before final deployment.
**Tomorrow:** Deploy live to Vercel, verify live Gemini + Upstash + Neon + Resend integration end-to-end, polish responsive UI, and finalize all documentation.

## Day 6 — 2026-12-17
**Hours worked:** 5
**Shipped today:** Deployed Meterline live to `https://llm-cost-optimizer-one.vercel.app/` with Neon PostgreSQL, Upstash Redis, Gemini, and Resend configured; diagnosed and fixed split-screen header wrapping (`src/components/layout/site-header.tsx`); separated Redis store permission errors (`503`) from rate-limit exceedances (`429`) in `src/lib/security/rate-limit.ts`; added resilient Gemini model fallback (`gemini-3.5-flash-lite` -> `gemini-3.1-flash-lite` -> `gemini-3.8-flash`) in `src/lib/ai/extract-workload-handler.ts`; added `DEVLOG.md` and two simulated discovery scenarios in `CUSTOMER_CONVERSATIONS.md` (with Conversation 3 honestly left pending); and updated `README.md` with the live URL.
**Learned:** Upstash read-only REST tokens raise `NOPERM` on `INCR`/`EVAL` which previously masked as a `429` rate limit until separated cleanly, and Gemini Flash-Lite delivers ~1.5s structured JSON extraction even during demand spikes on larger Flash models.
**Stuck on:** Completing a third live customer interview before submission; keeping simulated scenarios transparently labeled rather than fabricating transcripts.
**Tomorrow:** Monitor live Vercel deployment, capture final screenshots/demo video, and run mobile Lighthouse audit.
