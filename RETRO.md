# Engineering Retrospective (`RETRO.md`)

## 1. What was the hardest bug you hit, and how did you find it?

The hardest failure occurred during `next build` after adding the dynamic public report route `/reports/[shareId]` alongside Next.js 16's `cacheComponents: true` flag. TypeScript compiled with zero errors, and `/`, `/analyze`, and `/dashboard` prerendered without warnings, yet `next build` aborted with `CLIENT_HOOK_DYNAMIC: Next.js encountered URL data usePathname() in a Client Component outside of <Suspense>`.

Initially, I suspected `app/reports/[shareId]/page.tsx` itself because that was the only route failing, and I verified its `<Suspense>` wrapper around the async database fetch. That did not clear the error. Reading the stack trace carefully and checking `node_modules/next/dist/docs` revealed that `SiteHeader` in the root `app/layout.tsx` called `usePathname()`, which Next.js 16 classifies as request-time URL data during partial prerendering. Because `SiteHeader` rendered outside `<Suspense>` in the root layout, every dynamic route inherited an un-suspended client hook boundary. Wrapping `<SiteHeader />` inside `<Suspense>` with a fixed-height placeholder in `app/layout.tsx` resolved the prerender failure immediately with zero layout shift. A secondary environment bug happened when Windows Smart App Control blocked Rollup's native `.node` binary during `vitest run`; overriding `rollup` with `@rollup/wasm-node` fixed local test execution without breaking Linux CI.

## 2. What decision did you reverse during the week, and what changed your mind?

Early in the build, I implemented `modelDowngrade` as a simple static 1-to-1 lookup (`recommendedDowngrade` per model) and paired it with `next/font/google` for typography. Both choices felt clean initially, yet both broke real requirements once tested end-to-end.

First, `next/font/google` caused `next build` to fail inside offline/sandboxed environments whenever `fonts.googleapis.com` was unreachable, threatening CI reliability if Google Fonts throttled requests. Replacing it with a clean sans/mono system font stack in `app/globals.css` eliminated external build dependencies and reduced font-swap layout shift. Second, static 1-to-1 downgrade links ignored a team's actual task type and quality tolerance: recommending `gpt-4.1-mini` or `claude-haiku-5-5` blindly for `code_generation` or `"must stay frontier"` workloads creates instant distrust with staff engineers. Reversing that design to filter candidates by `(taskType, qualityRequirement)` and surface a **Top 3 Model Options** comparison across all six providers (`OpenAI`, `Anthropic`, `Google`, `Mistral`, `DeepSeek`, `Groq`) lets engineering teams compare price, quality tier, and cross-provider migration trade-offs transparently before approving any change.

## 3. How did your intake prompt evolve?

The first version of `WORKLOAD_EXTRACTION_PROMPT` extracted a single flat JSON object (`name`, `provider`, `model`, `monthlyInputTokens`, `monthlyOutputTokens`, `requestsPerMonth`, `cachingEligible`, `batchEligible`) and used a non-strict Zod schema. Testing realistic founder descriptions exposed two failure modes immediately.

First, giving the early prompt a multi-workload sentence—*"We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets"*—caused Gemini to either drop the nightly tagging job completely or sum both request counts into one distorted line. Second, without explicit negative rules, the model occasionally assumed `monthlyOutputTokens` equaled `monthlyInputTokens` when output length wasn't stated, or appended extra guessed keys. I refactored both the prompt and schema into `{ workloads: [...] }` using `.strict()` Zod validation, added `taskType`, `qualityRequirement`, `cacheableInputShare`, and `batchEligibleShare`, and added strict rules forbidding token equality assumptions or daily-to-monthly multiplication without stated operating days. Unknown fields must return `null` and appear in `missingFields`, while derived fields appear in `inferredFields` for human review before any financial math runs.

## 4. How did you use AI coding tools?

I used AI coding assistants (Gemini / coding agent workflows) as an accelerator for scaffolding TypeScript modules, generating Vitest test skeletons, reviewing Next.js 16 `cacheComponents` documentation, and drafting UI components inside the light-themed Tailwind system. Having an assistant helped rapidly structure the six-provider catalog, SQL migration scripts, and repetitive form bindings.

However, I explicitly did not trust AI coding tools with two domains: **provider pricing accuracy** and **financial/concurrency invariants**. Every token rate, cache write multiplier, minimum prefix threshold, and Batch-vs-Caching stacking rule was verified directly against official provider documentation via live web search (`PRICING_SOURCES.md`). During implementation, an AI-generated chart component also introduced a React 19 `react-hooks/immutability` bug by mutating a `let running` accumulator inside `.map()`, and an earlier Redis check used an in-memory fallback pattern that would leak spend across serverless instances. Catching those issues during `eslint` and code review reinforced keeping deterministic math, immutable reductions, and atomic Lua Redis scripts under strict manual verification and automated unit tests.

## 5. Self-rating (1–10) with one sentence of reasoning each

- **Discipline (7/10):** Commits and build logs were tracked across the week, though live deployment, recording walkthroughs, and customer interviews were scheduled toward Days 5–6 rather than earlier.
- **Code quality (9/10):** All pricing data, strategy math, database queries, PII sanitization, and UI components are cleanly separated, strictly typed, and verified by 21 passing tests and zero ESLint/TypeScript errors.
- **Design sense (8/10):** The warm-white and charcoal light palette avoids generic dark-navy AI templates and foregrounds tabular numbers, waterfalls, and top-3 comparisons cleanly.
- **Problem-solving (9/10):** Debugging Next.js 16 `cacheComponents` hook boundaries, Rollup Windows Smart App Control blocks, and provider-specific Batch+Cache stacking rules required methodical root-cause fixes.
- **Product thinking (8/10):** Gating downgrades behind explicit approval, refusing to double-count levers, and showing an honest under-$50 optimal state build genuine buyer trust, while leaving customer discovery open for real-world validation rather than fabricating quotes.
