import Link from "next/link";
import {
  ArrowRight,
  Calculator,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
  TrendingDown,
} from "lucide-react";
import LandingPreview from "../src/components/landing/landing-preview";
import { MODEL_PRICING } from "../src/data/model-pricing";

const STRATEGIES = [
  {
    step: "01",
    title: "Model Downgrade",
    detail:
      "Evaluates verified lower-tier models on the same provider (e.g., GPT-4.1 → GPT-4.1 mini or Claude Sonnet 5.5 → Haiku 5.5) with explicit quality caveats and user approval before counting savings.",
  },
  {
    step: "02",
    title: "Prompt Caching",
    detail:
      "Splits monthly input tokens into uncached, cache-write, and cache-read buckets while enforcing each provider's minimum prefix length (e.g., 1,024 tokens for OpenAI, 512 for Claude 5.5, 2,048 for Gemini 2.5).",
  },
  {
    step: "03",
    title: "Batch Processing",
    detail:
      "Applies verified 50% asynchronous batch discounts only to eligible volume shares — and refuses illegal stacking where OpenAI prohibits combining Batch API with prompt caching.",
  },
  {
    step: "04",
    title: "Smart Routing",
    detail:
      "Prices simple, standard, and complex traffic segments independently on budget, mid-tier, and flagship models against post-cache/post-batch spend to prevent double-counting.",
  },
  {
    step: "05",
    title: "Meterline Committed-Use",
    detail:
      "Models a flat 20% committed-use reduction strictly on remaining post-optimization eligible spend rather than raw Day-0 baseline spend.",
  },
];

const FAQS = [
  {
    q: "Is my data stored?",
    a: "Draft workloads stay in your browser by default. If you publish a shareable report, Meterline saves a sanitized snapshot in PostgreSQL and strips emails, company names, roles, and API secrets from the public URL.",
  },
  {
    q: "How accurate is this?",
    a: "Baseline token rates are verified against official provider pricing pages (dated December 16, 2026) and computed deterministically in TypeScript. Cache hit rates and routing splits are explicit assumptions you can adjust or override.",
  },
  {
    q: "Do I need an account before seeing my cost analysis?",
    a: "No. You can describe workloads in plain English or enter them manually across six providers and inspect full optimization results immediately without signing in.",
  },
  {
    q: "Does Gemini calculate my financial numbers?",
    a: "No. Gemini is used only to extract structured workload fields from plain-English text. Every cost breakdown, downgrade comparison, and savings figure runs in deterministic TypeScript.",
  },
  {
    q: "How do you avoid double-counting overlapping discounts?",
    a: "Levers run in strict sequential order (Downgrade → Caching → Batch → Smart Routing → 20% Committed-Use). When a provider like OpenAI or Groq prohibits stacking Batch API and prompt caching, Meterline refuses to stack both.",
  },
];

export default function LandingPage() {
  const verifiedProviders = Array.from(
    new Set(MODEL_PRICING.map((m) => m.provider))
  );

  return (
    <main>
      {/* Hero */}
      <section className="border-b border-[#e4e1d8] bg-[#faf9f6]">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:items-center lg:py-20">
          <div className="space-y-6 lg:col-span-6">
            <p className="inline-flex items-center gap-2 rounded-full border border-[#cfcbc0] bg-white px-3 py-1 text-xs font-medium text-[#464e56]">
              LLM FinOps & Cost Optimization Platform
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-[#14171a] sm:text-4xl lg:text-[42px] lg:leading-[1.15]">
              Understand your AI spending. Optimize every token.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-[#464e56]">
              Deterministic LLM cost breakdowns across six providers—model
              downgrades, prompt caching, batching, routing, and committed-use
              pricing—with transparent assumptions.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/analyze"
                className="inline-flex items-center gap-2 rounded-md bg-[#0f5c6e] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#0b4755]"
              >
                Analyze your AI costs
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/#how-it-works"
                className="inline-flex items-center gap-2 rounded-md border border-[#cfcbc0] bg-white px-5 py-2.5 text-sm font-medium text-[#14171a] transition-colors hover:bg-[#f3f1ec]"
              >
                Explore how it works
              </Link>
            </div>
            <p className="text-xs text-[#656e78]">
              No login required to analyze · Verified rate cards for{" "}
              {MODEL_PRICING.length} models across{" "}
              {verifiedProviders.join(", ")}
            </p>
          </div>

          <div className="lg:col-span-6">
            <LandingPreview />
          </div>
        </div>
      </section>

      {/* Problem & Solution */}
      <section className="border-b border-[#e4e1d8] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="grid gap-8 md:grid-cols-2">
            <div className="rounded-lg border border-[#e4e1d8] bg-[#faf9f6] p-6 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#656e78]">
                The Problem
              </p>
              <h2 className="text-xl font-semibold text-[#14171a]">
                Multi-model AI bills hide massive avoidable waste
              </h2>
              <p className="text-sm leading-relaxed text-[#464e56]">
                Engineering teams ship customer support, document extraction,
                and coding workloads across multiple LLM providers, yet struggle
                to answer basic financial questions: which workload drives the
                bill, whether prompts meet caching minimums, where async batch
                APIs apply, and how much quality-safe savings actually exist.
              </p>
            </div>

            <div className="rounded-lg border border-[#e4e1d8] bg-[#faf9f6] p-6 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0f5c6e]">
                The Meterline Solution
              </p>
              <h2 className="text-xl font-semibold text-[#14171a]">
                Auditable FinOps math, not guesswork percentages
              </h2>
              <p className="text-sm leading-relaxed text-[#464e56]">
                Describe your workloads in plain English or enter token volumes
                directly. Meterline pairs AI-assisted intake with a strict
                TypeScript pricing engine that evaluates five real-world
                optimization levers, surfaces every assumption and quality
                caveat, and publishes PII-stripped reports for engineering and
                finance review.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-b border-[#e4e1d8] bg-[#faf9f6]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 space-y-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0f5c6e]">
              Workflow
            </p>
            <h2 className="mt-1 text-2xl font-semibold text-[#14171a]">
              How Meterline works
            </h2>
            <p className="mt-1 text-sm text-[#464e56]">
              From plain-English workload description to a finance-ready
              optimization breakdown in four transparent steps.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-[#e4e1d8] bg-white p-5 space-y-2">
              <Sparkles className="h-5 w-5 text-[#0f5c6e]" />
              <h3 className="text-sm font-semibold text-[#14171a]">
                1. Describe or enter workloads
              </h3>
              <p className="text-xs leading-relaxed text-[#464e56]">
                Use Gemini-assisted extraction or manual entry. Inferred fields
                and missing fields are flagged explicitly before calculation.
              </p>
            </div>

            <div className="rounded-lg border border-[#e4e1d8] bg-white p-5 space-y-2">
              <Calculator className="h-5 w-5 text-[#0f5c6e]" />
              <h3 className="text-sm font-semibold text-[#14171a]">
                2. Compute baseline spend
              </h3>
              <p className="text-xs leading-relaxed text-[#464e56]">
                Input and output token costs are calculated deterministically per
                workload using verified provider rate cards.
              </p>
            </div>

            <div className="rounded-lg border border-[#e4e1d8] bg-white p-5 space-y-2">
              <TrendingDown className="h-5 w-5 text-[#0f5c6e]" />
              <h3 className="text-sm font-semibold text-[#14171a]">
                3. Evaluate 5 strategies
              </h3>
              <p className="text-xs leading-relaxed text-[#464e56]">
                Approve model downgrades, tune cache hit rates, set batch
                shares, and test segment routing without double-counting.
              </p>
            </div>

            <div className="rounded-lg border border-[#e4e1d8] bg-white p-5 space-y-2">
              <ShieldCheck className="h-5 w-5 text-[#0f5c6e]" />
              <h3 className="text-sm font-semibold text-[#14171a]">
                4. Share sanitized report
              </h3>
              <p className="text-xs leading-relaxed text-[#464e56]">
                Export a public optimization report with PII stripped, pricing
                references attached, and explicit trade-offs documented.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Optimization Strategies */}
      <section id="strategies" className="border-b border-[#e4e1d8] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 space-y-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0f5c6e]">
              Deterministic Pipeline
            </p>
            <h2 className="mt-1 text-2xl font-semibold text-[#14171a]">
              Five optimization strategies in strict sequence
            </h2>
            <p className="mt-1 text-sm text-[#464e56]">
              Each step operates on the remaining spend from the prior step,
              respecting provider-specific caching minimums and stacking limits.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {STRATEGIES.map((s) => (
              <div
                key={s.step}
                className="rounded-lg border border-[#e4e1d8] bg-[#faf9f6] p-5 space-y-2"
              >
                <span className="font-mono text-xs font-semibold text-[#0f5c6e]">
                  STRATEGY {s.step}
                </span>
                <h3 className="text-base font-semibold text-[#14171a]">
                  {s.title}
                </h3>
                <p className="text-xs leading-relaxed text-[#464e56]">
                  {s.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Transparent Pricing & Savings */}
      <section
        id="pricing-transparency"
        className="border-b border-[#e4e1d8] bg-[#faf9f6]"
      >
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0f5c6e]">
                Source Transparency
              </p>
              <h2 className="mt-1 text-2xl font-semibold text-[#14171a]">
                Verified Provider Rate Card Snapshot
              </h2>
              <p className="mt-1 text-sm text-[#464e56]">
                Every calculation references official provider pricing (USD per
                1M tokens), separated from engine logic and audited on December
                15, 2026.
              </p>
            </div>
            <Link
              href="/analyze"
              className="rounded-md bg-[#0f5c6e] px-4 py-2 text-sm font-medium text-white hover:bg-[#0b4755]"
            >
              Calculate your workloads
            </Link>
          </div>

          <div className="overflow-x-auto rounded-lg border border-[#e4e1d8] bg-white">
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead className="border-b border-[#e4e1d8] bg-[#f3f1ec] text-[#464e56]">
                <tr>
                  <th className="p-3 font-semibold">Provider</th>
                  <th className="p-3 font-semibold">Model</th>
                  <th className="p-3 font-semibold text-right">Input / 1M</th>
                  <th className="p-3 font-semibold text-right">Output / 1M</th>
                  <th className="p-3 font-semibold text-right">
                    Cache Read / 1M
                  </th>
                  <th className="p-3 font-semibold text-right">
                    Batch Input / Output
                  </th>
                  <th className="p-3 font-semibold">Cache + Batch Stack</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f3f1ec] tabular-nums">
                {MODEL_PRICING.filter((m) =>
                  [
                    "gpt-4.1",
                    "gpt-4.1-mini",
                    "claude-sonnet-5-5",
                    "claude-haiku-5-5",
                    "gemini-2.5-pro",
                    "gemini-2.5-flash-lite",
                    "mistral-large-4",
                    "deepseek-v4-pro",
                    "llama-3.3-70b-versatile",
                  ].includes(m.model)
                ).map((item) => (
                  <tr key={`${item.provider}-${item.model}`}>
                    <td className="p-3 font-medium text-[#14171a]">
                      {item.provider}
                    </td>
                    <td className="p-3 font-mono text-[#14171a]">
                      {item.model}
                    </td>
                    <td className="p-3 text-right">
                      ${item.inputPricePerMillion.toFixed(2)}
                    </td>
                    <td className="p-3 text-right">
                      ${item.outputPricePerMillion.toFixed(2)}
                    </td>
                    <td className="p-3 text-right text-[#145a3a]">
                      {item.cachePricing?.readPricePerMillion != null
                        ? `$${item.cachePricing.readPricePerMillion.toFixed(3)}`
                        : "N/A"}
                    </td>
                    <td className="p-3 text-right">
                      {item.batchPricing?.inputPricePerMillion != null &&
                      item.batchPricing?.outputPricePerMillion != null
                        ? `$${item.batchPricing.inputPricePerMillion.toFixed(2)} / $${item.batchPricing.outputPricePerMillion.toFixed(2)}`
                        : "N/A"}
                    </td>
                    <td className="p-3 text-[#464e56]">
                      {item.batchPricing?.stacksWithCaching
                        ? "Allowed"
                        : "Mutually exclusive"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Customer Use Cases */}
      <section className="border-b border-[#e4e1d8] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 space-y-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#0f5c6e]">
              Who It Is Built For
            </p>
            <h2 className="mt-1 text-2xl font-semibold text-[#14171a]">
              Built for engineering, FinOps, and product leaders
            </h2>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-lg border border-[#e4e1d8] bg-[#faf9f6] p-5 space-y-2">
              <Layers className="h-5 w-5 text-[#0f5c6e]" />
              <h3 className="text-sm font-semibold text-[#14171a]">
                AI Startups & Technical Founders
              </h3>
              <p className="text-xs leading-relaxed text-[#464e56]">
                Model unit economics per request and spot oversized flagship
                models before gross margins erode.
              </p>
            </div>
            <div className="rounded-lg border border-[#e4e1d8] bg-[#faf9f6] p-5 space-y-2">
              <Calculator className="h-5 w-5 text-[#0f5c6e]" />
              <h3 className="text-sm font-semibold text-[#14171a]">
                SaaS Product & Platform Teams
              </h3>
              <p className="text-xs leading-relaxed text-[#464e56]">
                Compare prompt caching, async batch processing, and multi-tier
                routing across customer-facing and background pipelines.
              </p>
            </div>
            <div className="rounded-lg border border-[#e4e1d8] bg-[#faf9f6] p-5 space-y-2">
              <ShieldCheck className="h-5 w-5 text-[#0f5c6e]" />
              <h3 className="text-sm font-semibold text-[#14171a]">
                Enterprise FinOps & Architecture
              </h3>
              <p className="text-xs leading-relaxed text-[#464e56]">
                Generate auditable, PII-stripped optimization reports with
                documented assumptions and official rate citations.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Trust & Privacy + FAQ */}
      <section id="trust-privacy" className="border-b border-[#e4e1d8] bg-[#faf9f6]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 space-y-12">
          <div className="rounded-lg border border-[#e4e1d8] bg-white p-6 grid gap-6 md:grid-cols-3">
            <div className="space-y-1.5">
              <Lock className="h-4 w-4 text-[#0f5c6e]" />
              <h3 className="text-sm font-semibold text-[#14171a]">
                Server-Side Secret Isolation
              </h3>
              <p className="text-xs text-[#464e56]">
                Gemini API keys, Upstash Redis tokens, and Neon PostgreSQL
                credentials remain strictly server-side and are never exposed to
                browser bundles.
              </p>
            </div>
            <div className="space-y-1.5">
              <ShieldCheck className="h-4 w-4 text-[#0f5c6e]" />
              <h3 className="text-sm font-semibold text-[#14171a]">
                Shared $5/Day AI Budget Guard
              </h3>
              <p className="text-xs text-[#464e56]">
                Atomic Redis Lua budget reservation with UTC daily reset,
                retry deduplication, usage reconciliation, and fail-closed
                protection.
              </p>
            </div>
            <div className="space-y-1.5">
              <TrendingDown className="h-4 w-4 text-[#0f5c6e]" />
              <h3 className="text-sm font-semibold text-[#14171a]">
                Honest Savings Reporting
              </h3>
              <p className="text-xs text-[#464e56]">
                If your workloads are already optimal (&lt;$50/mo savings),
                Meterline tells you honestly and offers price-drop alerts
                instead of fake discounts.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-lg border border-[#e4e1d8] bg-white p-5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#656e78]">
                  Illustrative Operator Feedback
                </p>
                <span className="rounded bg-[#fef9e7] px-2 py-0.5 text-[11px] font-medium text-[#854d0e] border border-[#f3dc96]">
                  Mocked example (labeled)
                </span>
              </div>
              <p className="text-sm italic text-[#14171a]">
                &ldquo;Seeing why prompt caching beat batching on our OpenAI
                support prompts—and why we shouldn&apos;t double-count both—gave
                our VP of Engineering enough confidence to approve routing in
                one sprint.&rdquo;
              </p>
              <p className="text-xs text-[#656e78]">
                — Mocked quote placeholder (Staff Platform Engineer, Series A
                B2B SaaS)
              </p>
            </div>

            <h2 className="text-xl font-semibold text-[#14171a]">
              Frequently Asked Questions
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              {FAQS.map((item) => (
                <div
                  key={item.q}
                  className="rounded-lg border border-[#e4e1d8] bg-white p-5 space-y-1.5"
                >
                  <h3 className="text-sm font-semibold text-[#14171a]">
                    {item.q}
                  </h3>
                  <p className="text-xs leading-relaxed text-[#464e56]">
                    {item.a}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
