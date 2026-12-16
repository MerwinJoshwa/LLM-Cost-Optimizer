export type EmailDeliveryResult = {
  sent: boolean;
  provider: "resend" | "none";
  reason?: string;
};

export async function sendReportLinkEmail(options: {
  to: string;
  reportTitle: string;
  reportUrl: string;
  baselineMonthlyUsd: number;
  optimizedMonthlyUsd: number;
  monthlySavingsUsd: number;
}): Promise<EmailDeliveryResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return {
      sent: false,
      provider: "none",
      reason: "RESEND_API_KEY is not configured; report URL created without sending email.",
    };
  }

  const from =
    process.env.RESEND_FROM_EMAIL?.trim() ||
    "Meterline <onboarding@resend.dev>";

  const html = `
    <div style="font-family: Arial, sans-serif; color: #14171a; max-width: 560px; line-height: 1.5;">
      <p style="font-size: 12px; text-transform: uppercase; letter-spacing: 0.08em; color: #0f5c6e; font-weight: 600;">Meterline LLM Cost Optimizer</p>
      <h1 style="font-size: 20px; margin: 8px 0 12px;">${escapeHtml(options.reportTitle)}</h1>
      <p>Your deterministic LLM spend analysis is saved and ready to share:</p>
      <table style="width: 100%; border-collapse: collapse; margin: 16px 0; background: #faf9f6; border: 1px solid #e4e1d8;">
        <tr>
          <td style="padding: 10px 12px; font-size: 13px; color: #464e56;">Baseline Monthly Spend</td>
          <td style="padding: 10px 12px; font-size: 14px; font-weight: 600; text-align: right;">$${options.baselineMonthlyUsd.toFixed(2)}/mo</td>
        </tr>
        <tr>
          <td style="padding: 10px 12px; font-size: 13px; color: #464e56;">Projected Optimized Spend</td>
          <td style="padding: 10px 12px; font-size: 14px; font-weight: 600; text-align: right; color: #0f5c6e;">$${options.optimizedMonthlyUsd.toFixed(2)}/mo</td>
        </tr>
        <tr>
          <td style="padding: 10px 12px; font-size: 13px; color: #145a3a;">Projected Monthly Savings</td>
          <td style="padding: 10px 12px; font-size: 15px; font-weight: 700; text-align: right; color: #145a3a;">-$${options.monthlySavingsUsd.toFixed(2)}/mo</td>
        </tr>
      </table>
      <p style="margin: 20px 0;">
        <a href="${escapeHtml(options.reportUrl)}" style="display: inline-block; background: #0f5c6e; color: #ffffff; text-decoration: none; padding: 10px 16px; border-radius: 6px; font-size: 14px; font-weight: 600;">View Public Optimization Report</a>
      </p>
      <p style="font-size: 12px; color: #656e78;">Note: Personal emails, company names, and API keys are stripped from the public report link.</p>
    </div>
  `;

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [options.to],
        subject: `Your Meterline Optimization Report (Saves $${options.monthlySavingsUsd.toFixed(2)}/mo)`,
        html,
      }),
    });

    if (!response.ok) {
      return {
        sent: false,
        provider: "resend",
        reason: "Email provider returned an error; report link was still saved.",
      };
    }

    return { sent: true, provider: "resend" };
  } catch {
    return {
      sent: false,
      provider: "resend",
      reason: "Could not reach email provider; report link was still saved.",
    };
  }
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
