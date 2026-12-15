# Pricing Sources & Verification Log

All token rates in `src/data/model-pricing.ts` are denominated in **USD per 1,000,000 tokens** and were verified on **2026-12-15** against official provider pricing documentation.

## OpenAI (`https://openai.com/api/pricing/`)

| Model | Status | Standard Input | Cached Input (Read) | Cache Min Tokens | Output | Batch Input (50% off) | Batch Output (50% off) | Cache + Batch Stack |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- |
| `gpt-5` | Active | $1.25 | $0.125 | 1,024 | $10.00 | $0.625 | $5.00 | No (mutually exclusive) |
| `gpt-4.1` | Legacy | $2.00 | $0.50 | 1,024 | $8.00 | $1.00 | $4.00 | No (mutually exclusive) |
| `gpt-4.1-mini` | Legacy | $0.40 | $0.10 | 1,024 | $1.60 | $0.20 | $0.80 | No (mutually exclusive) |
| `gpt-4.1-nano` | Legacy | $0.10 | $0.025 | 1,024 | $0.40 | $0.05 | $0.20 | No (mutually exclusive) |
| `gpt-4o` | Legacy | $2.50 | $1.25 | 1,024 | $10.00 | $1.25 | $5.00 | No (mutually exclusive) |
| `gpt-4o-mini` | Legacy | $0.15 | $0.075 | 1,024 | $0.60 | $0.075 | $0.30 | No (mutually exclusive) |

- OpenAI prompt caching activates automatically on prefixes >= 1,024 tokens (in 128-token increments) with no cache write surcharge.
- OpenAI Batch API (`/v1/batches`) provides a 50% discount with up to 24-hour turnaround and does not stack with prompt caching.

## Anthropic (`https://www.anthropic.com/pricing`)

| Model | Status | Base Input | Cache Write (5m TTL, 1.25x) | Cache Read | Cache Min Tokens | Output | Batch Input (50% off) | Batch Output (50% off) | Cache + Batch Stack |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :--- |
| `claude-opus-5-5` | Active | $4.00 | $5.00 | $0.20 | 512 | $20.00 | $2.00 | $10.00 | Yes |
| `claude-sonnet-5-5` | Active | $2.00 | $2.50 | $0.10 | 512 | $10.00 | $1.00 | $5.00 | Yes |
| `claude-haiku-5-5` (<=100K) | Active | $0.10 | $0.125 | $0.01 | 512 | $0.50 | $0.05 | $0.25 | Yes |
| `claude-sonnet` (3.x/4.x alias) | Legacy | $3.00 | $3.75 | $0.30 | 1,024 | $15.00 | $1.50 | $7.50 | Yes |

- Anthropic Message Batches API applies a 50% discount that stacks with prompt caching multipliers.
- Note: `claude-haiku-5-5` prompts exceeding 100K tokens bill at a higher tier ($0.50/M input, $2.50/M output); Meterline documents the <=100K standard tier and surfaces this assumption.

## Google Gemini (`https://ai.google.dev/gemini-api/docs/pricing`)

| Model | Status | Standard Input | Context Cache Read | Cache Min Tokens | Output | Batch Input (50% off) | Batch Output (50% off) | Cache + Batch Stack |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- |
| `gemini-flash` (`gemini-2.5-flash`) | Legacy | $0.30 | $0.03 | 2,048 | $2.50 | $0.15 | $1.25 | Yes (explicit `cachedContent`) |
| `gemini-2.5-flash` | Legacy | $0.30 | $0.03 | 2,048 | $2.50 | $0.15 | $1.25 | Yes (explicit `cachedContent`) |
| `gemini-2.5-pro` (<=200K) | Legacy | $1.25 | $0.125 | 2,048 | $10.00 | $0.625 | $5.00 | Yes (explicit `cachedContent`) |

- Gemini Context Caching incurs a separate hourly storage fee when explicit caches are kept alive; Meterline models per-token read/write pricing and explicitly notes hourly storage fees in strategy limitations.
- If a model is not present in `src/data/model-pricing.ts`, Meterline rejects calculation with `Verified pricing unavailable` rather than guessing prices.
