# Automated Test Suite

Tests are implemented with **Vitest** and run deterministically without making live Gemini, Redis, Resend, or PostgreSQL network calls.

## Command

```bash
npm test
```

## Latest Observed Run

- **Test files**: 4 passed (4 total)
- **Tests**: 23 passed (23 total)
- **TypeScript (`npx tsc --noEmit`)**: 0 errors
- **ESLint (`npm run lint`)**: 0 errors, 0 warnings
- **Production build (`npm run build`)**: Passed

## Test Inventory

### 1. `src/lib/cost-engine.test.ts` (9 tests)
- Baseline input token cost calculation
- Baseline output token cost calculation
- Combined single-workload monthly cost
- Multi-workload aggregation
- Empty breakdown and zero-cost handling for empty portfolio
- Workload name mapping
- Throws on unsupported or unverified provider/model pricing
- Throws on negative token counts or zero request volume

### 2. `src/lib/optimization/engine.test.ts` (6 tests)
- Model downgrade requires explicit user approval before applying savings to pipeline
- Prompt caching enforces provider-specific minimum prefix token lengths (e.g., 1,024 tokens on OpenAI) and splits uncached / cache-write / cache-read buckets
- Batch processing prohibits illegal stacking with prompt caching on OpenAI (`skipped_conflict`) while allowing valid stacking on Anthropic
- Smart routing evaluates segment-aware model pricing against post-cache/post-batch spend with zero double-counting, and committed-use 20% applies strictly to remaining eligible spend
- Conversion classification triggers `high_savings` (>$1,000/mo) and `no_significant_savings` (<$50/mo) deterministically
- Evaluates all 6 providers (`OpenAI`, `Anthropic`, `Google`, `Mistral`, `DeepSeek`, `Groq`), enforces `must_stay_frontier` quality locks, and generates Top-3 model comparison options per workload

### 3. `src/lib/ai/extraction-and-budget.test.ts` (6 tests)
- Valid structured Gemini workload extraction passes Zod validation (including `null` and `missingFields`)
- Rejects invalid providers, negative token counts, and unexpected extra fields (`.strict()`)
- Validates multi-line plain-English extractions (`workloads[]`) and rejects empty arrays
- Shared `$5/day` Redis budget guard rejects requests once exhausted and deduplicates retries via `idempotencyKey`
- Concurrent budget reservations enforce the cap atomically without overspending
- Budget verification fails closed when Redis throws an error

### 4. `src/lib/reports/sanitize.test.ts` (2 tests)
- Strips emails, API secret patterns, and phone numbers from public report text
- Generates unguessable share IDs and omits internal workload IDs from public report JSON
