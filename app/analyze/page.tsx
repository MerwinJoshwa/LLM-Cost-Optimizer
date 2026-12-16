import type { Metadata } from "next";
import OptimizerDashboard from "../../src/components/optimizer-dashboard";

export const metadata: Metadata = {
  title: "Analyze & Optimize Workloads",
  description:
    "Describe your LLM workloads in plain English or enter details manually to evaluate deterministic baseline cost and optimization strategies.",
};

export default function AnalyzePage() {
  return <OptimizerDashboard />;
}
