# Product Metrics (`METRICS.md`)

Meterline is a **lead-generation and diagnostic FinOps tool** that an engineer or founder uses a few times a year (when bills spike, launching a new AI feature, or renegotiating capacity). **Daily Active Users (DAU) is the wrong metric** because healthy users fix their model routing once and do not log in daily.

## North Star Metric

**Weekly Qualified High-Savings Reports Generated** (count of distinct completed optimization reports where projected savings exceed `$1,000/month` and the report is saved/shared).

**Why:** This single metric captures both sides of Meterline's dual goal—(1) the visitor received a complete, credible financial breakdown high enough to justify changing production infrastructure, and (2) the output entered Meterline's lead/viral sharing funnel without inflating vanity pageviews.

## 3 Input Metrics That Drive the North Star

1. **Intake-to-Calculation Completion Rate (`workload_analysis_completed / workload_analysis_started`):** Measures how cleanly users get past plain-English extraction or manual input into real numbers. Target: `>= 55%`.
2. **Shareable Report Publish Rate (`report_generated / completed analyses`):** Measures whether results feel trustworthy enough to copy and share with a co-founder, CTO, or finance lead. Target: `>= 25%`.
3. **High-Savings Call Request Rate (`committed_use_contact_requested / high-savings reports`):** Measures commercial resonance of the 20% committed-use offer among qualified `>$1,000/mo` accounts. Target: `>= 15%`.

## What We Would Instrument First

We instrumented privacy-safe server-side events in `app/api/analytics/route.ts` backed by PostgreSQL `analytics_events` (`workload_analysis_started`, `workload_analysis_completed`, `report_generated`, `committed_use_contact_requested`, `price_drop_notification_requested`). The very first funnel step to instrument deeply in production is **drop-off between `workload_analysis_started` (Gemini extraction) and `workload_analysis_completed` (user clicks "Add to calculator")**, paired with which `missingFields` caused abandonment—because intake friction kills every downstream metric.

## What Number Would Make Us Change Direction

If, after **200+ qualified `>$1,000/mo` savings reports**, the **High-Savings Call Request Rate stays below `3%`** (fewer than 6 inquiries) while **Shareable Report Publish Rate remains `> 25%`**, users value the free calculator for internal tuning (caching/downgrades) but reject buying committed-use capacity from a third party. At `< 3%` call conversion, we would pivot monetization from committed-use capacity resale to a paid self-serve FinOps SaaS tier (`$99–$199/mo` automated telemetry + Slack/CI cost regression alerts).
