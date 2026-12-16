# Pricing Sources

All token rates in `src/data/model-pricing.ts` are denominated in USD per 1,000,000 tokens. Every price below traces to an official provider pricing page.

## OpenAI
- `gpt-5`: input $1.25 / output $10.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-16
- Prompt caching (`gpt-5`): read $0.125 per 1M tokens (min 1,024 tokens, no write surcharge) — https://openai.com/api/pricing/ — checked 2026-12-16
- Batch API (`gpt-5`): input $0.625 / output $5.00 per 1M tokens (50% off; does not stack with caching) — https://openai.com/api/pricing/ — checked 2026-12-16
- `gpt-4.1`: input $2.00 / output $8.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-16
- Prompt caching (`gpt-4.1`): read $0.50 per 1M tokens (min 1,024 tokens) — https://openai.com/api/pricing/ — checked 2026-12-16
- Batch API (`gpt-4.1`): input $1.00 / output $4.00 per 1M tokens (50% off; does not stack with caching) — https://openai.com/api/pricing/ — checked 2026-12-16
- `gpt-4.1-mini`: input $0.40 / output $1.60 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-16
- Prompt caching (`gpt-4.1-mini`): read $0.10 per 1M tokens (min 1,024 tokens) — https://openai.com/api/pricing/ — checked 2026-12-16
- `gpt-4.1-nano`: input $0.10 / output $0.40 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-16
- Prompt caching (`gpt-4.1-nano`): read $0.025 per 1M tokens (min 1,024 tokens) — https://openai.com/api/pricing/ — checked 2026-12-16
- `gpt-4o`: input $2.50 / output $10.00 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-16
- `gpt-4o-mini`: input $0.15 / output $0.60 per 1M tokens — https://openai.com/api/pricing/ — checked 2026-12-16

## Anthropic
- `claude-opus-5-5`: input $4.00 / output $20.00 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-16
- Prompt caching (`claude-opus-5-5`): write $5.00 (5m TTL) / read $0.20 per 1M tokens (min 512 tokens; stacks with Batch) — https://www.anthropic.com/pricing — checked 2026-12-16
- Batch API (`claude-opus-5-5`): input $2.00 / output $10.00 per 1M tokens (50% off; stacks with caching) — https://www.anthropic.com/pricing — checked 2026-12-16
- `claude-sonnet-5-5`: input $2.00 / output $10.00 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-16
- Prompt caching (`claude-sonnet-5-5`): write $2.50 (5m TTL) / read $0.10 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-16
- `claude-sonnet` (legacy 3.x/4.x alias): input $3.00 / output $15.00 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-16
- `claude-haiku-5-5` (<=100K prompts): input $0.10 / output $0.50 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-16
- Prompt caching (`claude-haiku-5-5`): write $0.125 (5m TTL) / read $0.01 per 1M tokens — https://www.anthropic.com/pricing — checked 2026-12-16

## Google
- `gemini-2.5-pro` (<=200K prompts): input $1.25 / output $10.00 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- Prompt caching (`gemini-2.5-pro`): read $0.125 per 1M tokens (min 2,048 tokens; storage hourly fee noted separately) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- Batch API (`gemini-2.5-pro`): input $0.625 / output $5.00 per 1M tokens (50% off; stacks with explicit `cachedContent`) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- `gemini-2.5-flash` (and `gemini-flash` alias): input $0.30 / output $2.50 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- Prompt caching (`gemini-2.5-flash`): read $0.03 per 1M tokens (min 2,048 tokens) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- `gemini-2.5-flash-lite`: input $0.10 / output $0.40 per 1M tokens — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16
- Prompt caching (`gemini-2.5-flash-lite`): read $0.01 per 1M tokens (min 2,048 tokens) — https://ai.google.dev/gemini-api/docs/pricing — checked 2026-12-16

## Mistral
- `mistral-large-4`: input $0.70 / output $2.10 per 1M tokens — https://mistral.ai/pricing/ — checked 2026-12-16
- Prompt caching (`mistral-large-4`): read $0.07 per 1M tokens (10% of standard input) — https://mistral.ai/pricing/ — checked 2026-12-16
- Batch API (`mistral-large-4`): input $0.35 / output $1.05 per 1M tokens (50% off; does not stack with caching) — https://mistral.ai/pricing/ — checked 2026-12-16
- `magistral-small`: input $0.50 / output $1.50 per 1M tokens — https://mistral.ai/pricing/ — checked 2026-12-16
- `mistral-small-4`: input $0.15 / output $0.60 per 1M tokens — https://mistral.ai/pricing/ — checked 2026-12-16
- `ministral-3-3b`: input $0.10 / output $0.10 per 1M tokens — https://mistral.ai/pricing/ — checked 2026-12-16

## DeepSeek
- `deepseek-v4-pro` (peak list rate): input $1.32 / output $3.96 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-16
- Context caching (`deepseek-v4-pro`): cache hit $0.044 per 1M tokens (peak) / $0.022 (off-peak) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-16
- Off-peak scheduling (`deepseek-v4-pro`): input $0.66 / output $1.98 per 1M tokens (50% off peak) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-16
- `deepseek-flash` (peak list rate): input $0.30 / output $1.20 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-16
- Context caching (`deepseek-flash`): cache hit $0.006 per 1M tokens (peak) / $0.003 (off-peak) — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-16
- `deepseek-flash-offpeak`: input $0.15 / output $0.60 per 1M tokens — https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-16

## Groq (Hosted Open-Weight Llama)
- `llama-3.3-70b-versatile`: input $0.59 / output $0.79 per 1M tokens — https://console.groq.com/docs/pricing — checked 2026-12-16
- Batch API (`llama-3.3-70b-versatile`): input $0.295 / output $0.395 per 1M tokens (50% off; does not stack with caching) — https://console.groq.com/docs/pricing — checked 2026-12-16
- `llama-4-maverick-17b`: input $0.20 / output $0.60 per 1M tokens — https://console.groq.com/docs/pricing — checked 2026-12-16
- `llama-3.1-8b-instant`: input $0.05 / output $0.08 per 1M tokens — https://console.groq.com/docs/pricing — checked 2026-12-16
- Batch API (`llama-3.1-8b-instant`): input $0.025 / output $0.04 per 1M tokens (50% off) — https://console.groq.com/docs/pricing — checked 2026-12-16
