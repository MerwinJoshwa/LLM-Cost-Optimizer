import Link from "next/link";

export default function SiteFooter() {
  return (
    <footer className="border-t border-[#e4e1d8] bg-[#f3f1ec]">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-2">
            <p className="text-sm font-semibold text-[#14171a]">Meterline</p>
            <p className="text-xs leading-relaxed text-[#464e56]">
              Understand your AI spending. Optimize every token. Deterministic
              LLM FinOps analysis built for engineering and finance teams.
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#656e78]">
              Platform
            </p>
            <ul className="space-y-1.5 text-sm text-[#464e56]">
              <li>
                <Link href="/analyze" className="hover:text-[#14171a]">
                  Workload Analyzer
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-[#14171a]">
                  Cost Dashboard
                </Link>
              </li>
              <li>
                <Link href="/#strategies" className="hover:text-[#14171a]">
                  Optimization Engine
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#656e78]">
              Methodology
            </p>
            <ul className="space-y-1.5 text-sm text-[#464e56]">
              <li>
                <Link href="/#how-it-works" className="hover:text-[#14171a]">
                  How Meterline Works
                </Link>
              </li>
              <li>
                <Link
                  href="/#pricing-transparency"
                  className="hover:text-[#14171a]"
                >
                  Verified Provider Pricing
                </Link>
              </li>
              <li>
                <Link href="/#trust-privacy" className="hover:text-[#14171a]">
                  Privacy & Budget Guardrails
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#656e78]">
              Calculation Guarantee
            </p>
            <p className="text-xs leading-relaxed text-[#464e56]">
              All baseline costs and optimization comparisons are calculated
              deterministically from verified provider rate cards. Public
              reports strip PII automatically.
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-col justify-between gap-2 border-t border-[#e4e1d8] pt-6 text-xs text-[#656e78] sm:flex-row">
          <p>Meterline LLM Cost Optimizer</p>
          <p>
            Pricing last verified December 15, 2026 against official OpenAI,
            Anthropic, and Google Gemini rate cards.
          </p>
        </div>
      </div>
    </footer>
  );
}
