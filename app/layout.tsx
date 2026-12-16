import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import SiteHeader from "../src/components/layout/site-header";
import SiteFooter from "../src/components/layout/site-footer";

export const metadata: Metadata = {
  title: {
    default: "Meterline — LLM FinOps & AI Cost Optimization Platform",
    template: "%s | Meterline",
  },
  description:
    "Understand your AI spending and optimize every token. Deterministic LLM baseline costing, model downgrade analysis, prompt caching, batch processing, and smart routing.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full flex flex-col bg-[#faf9f6] text-[#14171a]">
        <Suspense
          fallback={
            <div className="h-[61px] border-b border-[#e4e1d8] bg-[#faf9f6]" />
          }
        >
          <SiteHeader />
        </Suspense>
        <div className="flex-1">{children}</div>
        <SiteFooter />
      </body>
    </html>
  );
}
