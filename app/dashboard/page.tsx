import type { Metadata } from "next";
import CostAnalysisDashboard from "../../src/components/dashboard/cost-analysis-dashboard";

export const metadata: Metadata = {
  title: "Cost Analysis Dashboard",
  description:
    "View total monthly and annualized LLM expenditure, cost by provider and model, and baseline vs. optimized spend.",
};

export default function DashboardPage() {
  return <CostAnalysisDashboard />;
}
