import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { expenses, settlements, groups } from "@/lib/mock-data";
import { formatCurrency } from "@/lib/utils";
import type { ChatMessage } from "@/lib/types";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const { prompt, history = [], language = "en", groupId } = body as {
    prompt: string;
    history?: ChatMessage[];
    language?: string;
    groupId?: string | null;
  };

  const group = groupId ? groups.find((candidate) => candidate.id === groupId) : undefined;
  const subsetExpenses = group
    ? expenses.filter((expense) => expense.groupId === group.id)
    : expenses.slice(0, 8);
  const subsetSettlements = group
    ? settlements.filter((settlement) => settlement.groupId === group.id)
    : settlements.slice(0, 5);

  const baseline = `I analyzed ${subsetExpenses.length} expenses.${
    subsetSettlements.length ? ` ${subsetSettlements.length} settlements are active.` : ""
  }`;

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({
      reply: `${baseline} Configure GEMINI_API_KEY for conversational intelligence.`,
    });
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    const systemPrompt = `You are Splitwise AI, an expert finance assistant. Respond in ${language}. Provide crisp answers with bullet points where useful. If asked for numbers, use the data provided.`;

    const context = `Group: ${group?.name ?? "Personal"}
Expenses:
${subsetExpenses
      .map((expense) => `${expense.title} • ${formatCurrency(expense.amount, expense.currency)} • ${expense.category}`)
      .join("\n")}
Settlements:
${subsetSettlements
      .map((settlement) => `${settlement.from} owes ${settlement.to} ${formatCurrency(settlement.amount, "USD")}`)
      .join("\n")}
`;

    const result = await model.generateContent({
      contents: [
        { role: "user", parts: [{ text: systemPrompt }] },
        ...history.map((message) => ({ role: message.role ?? "user", parts: [{ text: message.content }] })),
        { role: "user", parts: [{ text: `${context}\nQuestion: ${prompt}` }] },
      ],
    });

    const reply = result.response.text();
    return NextResponse.json({ reply });
  } catch (error) {
    console.error("Gemini chat error", error);
    return NextResponse.json({ reply: `${baseline} Gemini appears offline right now.` });
  }
}
