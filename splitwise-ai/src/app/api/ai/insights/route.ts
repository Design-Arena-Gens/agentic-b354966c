import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { nanoid } from "nanoid";
import { format } from "date-fns";
import { expenses, groups } from "@/lib/mock-data";
import type { AIInsight } from "@/lib/types";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const { groupId, language = "en" } = body as { groupId?: string | null; language?: string };

  const group = groupId ? groups.find((candidate) => candidate.id === groupId) : undefined;
  const groupExpenses = group
    ? expenses.filter((expense) => expense.groupId === group.id)
    : expenses.slice(0, 10);

  const baseInsight: AIInsight = {
    id: `ai_${nanoid(8)}`,
    groupId: group?.id ?? null,
    title: group
      ? `${group.name} spending pulse`
      : `Global spending health check`,
    summary: group
      ? `Gemini reviewed ${groupExpenses.length} transactions for ${group.name} and suggests balancing transport and food costs to stay under budget.`
      : `Gemini reviewed your latest synced expenses and highlights areas to optimize shared costs.`
          + " Configure GEMINI_API_KEY for richer guidance.",
    type: "trend",
    severity: "medium",
    createdAt: new Date().toISOString(),
    language,
    actions: [
      "Schedule a smart settlement run",
      "Enable budget alerts for quicker nudges",
    ],
  };

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ insight: baseInsight });
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    const prompt = `You are an AI finance co-pilot. Craft a short insight about recent expenses.
Language: ${language}.
Group: ${group?.name ?? "Personal dashboard"}.
Date: ${format(new Date(), "PPP")}.
Summaries should be concise (max 3 sentences) and include 2 actionable bullet points.

Recent expenses:
${groupExpenses
  .slice(0, 12)
  .map(
    (expense) =>
      `- ${expense.title} for ${expense.amount} ${expense.currency} in category ${expense.category} using split ${expense.splitMethod}`,
  )
  .join("\n")}
`;
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const [summary, ...actions] = text.split(/\n+/).filter(Boolean);

    const severity: AIInsight["severity"] = actions.join(" ").toLowerCase().includes("urgent")
      ? "high"
      : actions.join(" ").toLowerCase().includes("monitor")
        ? "medium"
        : "low";

    return NextResponse.json({
      insight: {
        ...baseInsight,
        summary: summary ?? baseInsight.summary,
        actions: actions.length ? actions : baseInsight.actions,
        severity,
      },
    });
  } catch (error) {
    console.error("Gemini insight error", error);
    return NextResponse.json({ insight: baseInsight });
  }
}
