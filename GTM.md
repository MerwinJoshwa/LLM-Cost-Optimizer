# Go-To-Market Plan (`GTM.md`)

## Exact Target User

**Primary persona:** Head of Engineering or Technical Co-founder at a **Seed-to-Series A B2B SaaS company (8–45 employees)** spending **$3,000–$25,000/month** on LLM APIs (typically across OpenAI and Anthropic) with 2–4 production AI features (customer support copilot, document extraction, or internal classification).

## The Exact Moment They Need Meterline

Their monthly OpenAI/Anthropic invoice jumps 40%+ after onboarding a larger customer or shipping a new AI workflow—right before a board update or runway review. At 9 PM, they search Google or ask in Slack: *"why is my OpenAI API bill so high"*, *"GPT-4.1 vs GPT-4.1 mini cost calculator"*, or *"OpenAI prompt caching vs batch API savings"*. They do not want an enterprise sales call or to install an SDK proxy just to see where money is leaking.

## Where They Spend Time Online

- **Communities & Discords:** Latent Space Discord, LlamaIndex Discord, MLOps Community Slack (`#llm-ops`), Hacker News (`Show HN`), and r/LocalLLaMA / r/SaaS.
- **Newsletters & Reading:** *Latent Space*, *Ben's Bites*, *The Pragmatic Engineer*, and *Import AI*.
- **X (Twitter) Lists:** Applied AI founders, FinOps/infra engineers, and Vercel/Next.js builders sharing real LLM bill breakdowns.

## Zero-Budget Plan to Reach the First 100 Users in 30 Days

1. **Days 1–7 (`Show HN` + Engineering Tear-Downs):** Publish a concrete post analyzing three real SaaS workload patterns (e.g., why prompt caching beats 50% Batch API on heavy-system-prompt support bots, and why OpenAI forbids stacking both) linking directly to `/analyze` with no login gate.
2. **Days 8–18 (Targeted Community Help):** Answer 20–30 active cost/latency threads in MLOps Community Slack, Latent Space Discord, and GitHub Discussions by sharing a live pre-filled `/reports/[shareId]` link tailored to the poster's exact token volumes.
3. **Days 19–30 (Benchmark & Pricing-Drop Mini-Posts):** Whenever a provider cuts token prices (or ships a new mini/lite tier), publish a 1-chart comparison post on X and LinkedIn within 24 hours showing updated monthly savings for a 50M-token workload.

## One Distribution Channel Only Meterline Can Use

**The Engineering-to-Finance Shareable Report Loop (`/reports/[shareId]`):** Because Meterline strips PII/secrets and attaches a dynamic Open Graph savings card (`$X/mo saved`) plus cited provider URLs, an engineer uses the public report URL directly in Notion/Slack to justify a model migration or budget request to their CEO or CFO. Every shared report becomes an authoritative, branded internal business case that introduces Meterline directly to the budget holder—something generic token calculators without shareable OG reports or anti-double-counting math cannot replicate.

## What Good Week-1 Numbers Look Like

- **250+** unique visitors reaching `/analyze`
- **90+** completed workload analyses (`>= 35%` intake completion)
- **25+** public shareable reports created (`/reports/[shareId]`)
- **4–6** high-savings (`>$1,000/mo`) committed-use review requests or price-drop signups
