import { NextResponse } from "next/server";
import { inngest } from "@/inngest/client";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const { budget } = body as {
    budget?: {
      id: string;
      label: string;
      spent: number;
      limit: number;
      threshold: number;
      recipients: string[];
    };
  };

  if (!budget) {
    return NextResponse.json({ error: "Missing budget payload" }, { status: 400 });
  }

  try {
    await inngest.send({
      name: "budget/threshold.reached",
      data: {
        name: budget.label,
        spent: budget.spent,
        limit: budget.limit,
        recipients: budget.recipients,
        threshold: budget.threshold,
      },
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Inngest send error", error);
    return NextResponse.json({ ok: false, error: (error as Error).message });
  }
}
