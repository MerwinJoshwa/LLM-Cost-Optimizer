# Landing Page Copy (`LANDING_COPY.md`)

## Hero

- **Headline (7 words):** Understand your AI spending. Optimize every token.
- **Subheadline (18 words):** Deterministic LLM cost breakdowns across six providers—model downgrades, prompt caching, batching, routing, and committed-use pricing—with transparent assumptions.
- **Primary CTA:** Analyze your AI costs (`/analyze`)
- **Secondary CTA:** Explore how it works (`/#how-it-works`)

## Social Proof Block (Mocked — Clearly Labeled)

> **Mocked Social Proof Example (for layout demonstration only; not a real customer quote):**  
> *"Seeing why prompt caching beat batching on our OpenAI support prompts—and why we shouldn't double-count both—gave our VP of Engineering enough confidence to approve routing in one sprint."*  
> — Mocked quote placeholder (Staff Platform Engineer, Series A B2B SaaS)

## 5 Real Frequently Asked Questions

1. **Is my data stored?**  
   Draft workloads stay in your browser by default. If you publish a shareable report, Meterline saves a sanitized snapshot in PostgreSQL and strips emails, company names, roles, and API secrets from the public URL.
2. **How accurate is this?**  
   Baseline token rates are verified against official provider pricing pages (dated December 16, 2026) and computed deterministically in TypeScript. Cache hit rates and routing splits are explicit assumptions you can adjust or override.
3. **Do I need an account before seeing my cost analysis?**  
   No. You can describe workloads in plain English or enter them manually across six providers and inspect full optimization results immediately without signing in.
4. **Does Gemini calculate my financial numbers?**  
   No. Gemini is used only to extract structured workload fields from plain-English text. Every cost breakdown, downgrade comparison, and savings figure runs in deterministic TypeScript.
5. **How do you avoid double-counting overlapping discounts?**  
   Levers run in strict sequential order (Downgrade → Caching → Batch → Smart Routing → 20% Committed-Use). When a provider like OpenAI or Groq prohibits stacking Batch API and prompt caching, Meterline refuses to stack both.
