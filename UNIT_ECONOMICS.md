# Unit Economics Model (`UNIT_ECONOMICS.md`)

> **Note:** All commercial and funnel figures below are explicitly modeled planning assumptions, not measured live revenue.

## 1. What a Converted Customer Is Worth to Meterline

Meterline sells committed-use LLM capacity and smart routing gateway volume at a **20% discount off provider list prices** to teams spending meaningfully on AI APIs.

- **Target converted customer baseline spend:** `$10,000/month` (`$120,000/year`) list API spend.
- **After Meterline optimization + 20% committed-use pricing:** Customer pays approximately `$6,000/month` (`$72,000/year`) in gross committed spend through Meterline's routing/capacity pool (saving `$4,000/month`).
- **Gross margin assumption:** Through aggregated provider volume commitments, enterprise tier discounts, and automated small-model routing arbitrage, assume a **18% blended gross margin** on committed throughput.
- **Gross profit per customer:** `$6,000/mo × 18% = $1,080/month` (`$12,960/year` gross profit). Assuming **18-month average net retention** (factoring logo churn offset by token volume expansion), **Customer LTV ≈ $19,440** gross profit.

## 2. Customer Acquisition Cost (CAC) by GTM Channel

- **Channel A — Organic Content (`Show HN`, X tear-downs, benchmark posts):** `$0` ad spend; ~15 hours of founder time/month (valued at `$75/hr` = `$1,125/mo`). At 3 paying customers/month from organic, **CAC ≈ $375**.
- **Channel B — Community & Discord Diagnostic Reports:** ~10 hours/month (`$750/mo` founder time) yielding ~2 paying customers/month → **CAC ≈ $375**.
- **Channel C — Shareable Report Referral Loop (`/reports/[shareId]` + OG Cards):** Near-zero marginal cost (`<$0.05` hosting + `$0.0006` Gemini extraction cost per report); even with 20% engineering maintenance overhead, **blended CAC ≈ $250–$450**, giving an **LTV:CAC ratio > 40:1** on founder-led organic channels (leaving ample room once paid acquisition scales).

## 3. Funnel Conversion Math (Report → Call → Paying Customer)

Assume **1,000 completed reports/month** at steady organic scale:
- **15%** qualify as high-savings (`>$1,000/mo` savings) = `150` qualified reports
- **20%** of qualified high-savings users book a call / submit committed-use inquiry = `30` calls booked
- **25%** of calls close into committed-use contracts = `7.5` (~7–8) new paying customers/month
- **Overall report-to-customer conversion:** `0.75%` (`7.5 / 1,000`)

Even at a `0.5%` overall conversion rate (`5 customers/month`) and conservative `$0.0006` Gemini Flash-Lite extraction cost (`$0.60` total AI cost for 1,000 analyses, capped at `$5/day` in Redis) plus `$40/month` Vercel/Neon/Resend infra, incremental tool profit exceeds `$5,000/month` in new MRR gross profit from Month 1 of closing deals.

## 4. What Must Be True to Drive $1M ARR in 18 Months

- `$1,000,000 ARR` (`$83,333 MRR`) in **gross profit** at `$1,080/mo` gross profit per customer requires **~77 active paying customers** (or **~14 paying customers** if counting `$72,000/yr` gross GMV, though SaaS valuation tracks net revenue/gross profit = **77 net customers**).
- To acquire **77 net customers over 18 months** (accounting for ~15% annual churn, needing ~90 gross wins = **5 new customers/month** average):
  1. Meterline must generate **~700–1,000 completed reports/month** (`~0.6%–0.75%` report-to-close).
  2. High-savings (`>$1,000/mo`) reports must convert to booked calls at `>= 18%`.
  3. Aggregated routing + committed-use provider agreements must sustain `>= 18%` blended gross margin after delivering the promised 20% discount to customers.
