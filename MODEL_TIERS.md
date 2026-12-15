# Model Tiers & Downgrade Policy

Meterline classifies verified models into three operational tiers (`budget`, `mid`, `flagship`) in `src/data/model-pricing.ts` and requires explicit user approval before counting downgrade savings.

## Tier Classification

| Provider | Budget Tier | Mid Tier | Flagship Tier |
| :--- | :--- | :--- | :--- |
| OpenAI | `gpt-4.1-nano`, `gpt-4o-mini` | `gpt-4.1-mini` | `gpt-4.1`, `gpt-4o`, `gpt-5` |
| Anthropic | `claude-haiku-5-5` | `claude-sonnet-5-5`, `claude-sonnet` | `claude-opus-5-5` |
| Google | `gemini-flash`, `gemini-2.5-flash` | — | `gemini-2.5-pro` |

## Default Downgrade Paths & Quality Caveats

- `gpt-4.1` → `gpt-4.1-mini`: Saves 80% on token rates. Caveat: evaluate multi-step reasoning and strict schema edge cases on a representative prompt set before switching.
- `gpt-4.1-mini` → `gpt-4.1-nano`: Saves 75% on token rates. Caveat: suitable primarily for narrow classification, triage, and simple extraction.
- `gpt-4o` → `gpt-4o-mini`: Saves 94% on token rates. Caveat: lower reasoning depth and multimodal nuance.
- `gpt-5` → `gpt-4.1-mini`: Saves 68% input / 84% output. Caveat: frontier reasoning tasks should remain on `gpt-5` (consider Smart Routing instead of a full downgrade).
- `claude-opus-5-5` → `claude-sonnet-5-5`: Halves input and output spend. Caveat: long-horizon agentic reliability may differ on hardest tasks.
- `claude-sonnet-5-5` → `claude-haiku-5-5`: Cuts token rates by 95% (<=100K prompts). Caveat: significant capability step-down for complex coding or open-ended synthesis.
- `gemini-2.5-pro` → `gemini-2.5-flash`: Saves 76% input / 75% output (<=200K prompts). Caveat: verify complex logic and code synthesis quality.

## Default Smart Routing Splits (Strategy 4)

When Smart Routing is enabled without custom user segment percentages, Meterline models a 3-tier split on the same provider:
- **50% Simple** → Budget model
- **35% Standard** → Mid-tier model (or Flash on Google)
- **15% Complex** → Flagship model
