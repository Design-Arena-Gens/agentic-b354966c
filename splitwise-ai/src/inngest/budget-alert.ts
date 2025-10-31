import { inngest } from "@/inngest/client";
import { Resend } from "resend";

export const budgetAlert = inngest.createFunction(
  { id: "budget-threshold-alert" },
  { event: "budget/threshold.reached" },
  async ({ event }) => {
    const resendKey = process.env.RESEND_API_KEY;
    if (!resendKey) {
      return { delivered: false, reason: "Missing RESEND_API_KEY" };
    }

    const resend = new Resend(resendKey);
    const { name, spent, limit, recipients } = event.data as {
      name: string;
      spent: number;
      limit: number;
      recipients: string[];
    };

    const subject = `Budget alert: ${name} is at ${Math.round((spent / limit) * 100)}%`;

    await resend.emails.send({
      from: "Splitwise AI <alerts@updates.splitwise-ai>",
      to: recipients,
      subject,
      html: `<p>${name} consumed <strong>${spent.toFixed(2)}</strong> of <strong>${limit.toFixed(2)}</strong>.</p>
        <p>Gemini suggests checking upcoming settlements and scheduling a reminder.</p>`,
    });

    return { delivered: true };
  },
);
