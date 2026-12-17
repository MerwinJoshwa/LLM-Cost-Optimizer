"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";

const NAV_ITEMS = [
  { href: "/analyze", label: "Analyzer" },
  { href: "/dashboard", label: "Cost Dashboard" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#strategies", label: "Strategies" },
  { href: "/#pricing-transparency", label: "Pricing Sources" },
];

export default function SiteHeader() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#e4e1d8] bg-[#faf9f6]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5 text-[#14171a] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0f5c6e] rounded"
        >
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-md border border-[#cfcbc0] bg-white"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#0f5c6e"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 18V8l4 4 4-6 4 5 4-3v10" />
              <path d="M3 18h18" />
            </svg>
          </span>
          <span className="whitespace-nowrap text-base font-semibold tracking-tight">
            Meterline
          </span>
        </Link>

        <nav aria-label="Primary navigation" className="hidden items-center gap-5 lg:flex">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href !== "/" &&
              !item.href.startsWith("/#") &&
              pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap text-sm transition-colors ${
                  active
                    ? "font-semibold text-[#0f5c6e]"
                    : "text-[#464e56] hover:text-[#14171a]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden shrink-0 items-center gap-3 lg:flex">
          <Link
            href="/analyze"
            className="whitespace-nowrap rounded-md bg-[#0f5c6e] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#0b4755]"
          >
            Analyze your AI costs
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          className="inline-flex items-center justify-center rounded-md border border-[#cfcbc0] bg-white p-2 text-[#14171a] lg:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#e4e1d8] bg-white px-4 py-4 lg:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-3">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded px-2 py-1.5 text-sm font-medium text-[#464e56] hover:bg-[#f3f1ec] hover:text-[#14171a]"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/analyze"
              onClick={() => setMobileOpen(false)}
              className="mt-1 rounded-md bg-[#0f5c6e] px-4 py-2.5 text-center text-sm font-medium text-white"
            >
              Analyze your AI costs
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
