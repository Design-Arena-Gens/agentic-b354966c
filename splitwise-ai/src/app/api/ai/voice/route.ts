import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { groups, users } from "@/lib/mock-data";
import type { Expense } from "@/lib/types";

const fallbackParse = (transcript: string, groupId?: string | null, currentUserId?: string): Expense => {
  const group = groupId ? groups.find((candidate) => candidate.id === groupId) : groups[0];
  const members = group ? group.members : users.map((user) => user.id);
  const paidBy = currentUserId ?? members[0];

  const amountMatch = transcript.match(/([0-9]+(?:\.[0-9]+)?)/);
  const amount = amountMatch ? Number(amountMatch[1]) : 0;
  const currency = transcript.includes("€") ? "EUR" : transcript.includes("₹") ? "INR" : "USD";
  const title = transcript.split("for")[0]?.trim() || "Voice expense";

  const splitMethod = transcript.toLowerCase().includes("percentage")
    ? "percentage"
    : transcript.toLowerCase().includes("exact")
      ? "exact"
      : "equal";

  const shares = members.map((member) => {
    if (splitMethod === "percentage") {
      return { userId: member, percentage: Math.round(100 / members.length) };
    }
    if (splitMethod === "exact") {
      return { userId: member, amount: Number((amount / members.length).toFixed(2)) };
    }
    return { userId: member };
  });

  return {
    id: `voice_${Date.now()}`,
    groupId: group?.id ?? groups[0].id,
    title,
    amount,
    currency,
    paidBy,
    splitMethod,
    shares,
    category: "other",
    createdAt: new Date().toISOString(),
  } as Expense;
};

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const { transcript, groupId, currentUserId } = body as {
    transcript: string;
    groupId?: string | null;
    currentUserId?: string;
  };

  if (!transcript) {
    return NextResponse.json({ action: "none", reply: "No transcript provided." });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const expense = fallbackParse(transcript, groupId, currentUserId);
    return NextResponse.json({ action: "add_expense", expense });
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    const group = groupId ? groups.find((candidate) => candidate.id === groupId) : groups[0];
    const members = group ? group.members : users.map((user) => user.id);
    const res = await model.generateContent({
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `Transcript: ${transcript}
Members: ${members.join(", ")}
Default payer: ${currentUserId ?? members[0]}

Return a valid JSON object with fields:
action -> one of add_expense, insight, none
title, amount, currency, category, splitMethod, shares (array of { userId, percentage?, amount? }).
If you cannot detect an expense, respond with {"action":"none"}.`,
            },
          ],
        },
      ],
    });

    const parsed = JSON.parse(res.response.text() || "{}") as {
      action: "add_expense" | "insight" | "none";
      title?: string;
      amount?: number;
      currency?: string;
      category?: string;
      splitMethod?: Expense["splitMethod"];
      shares?: Expense["shares"];
    };

    if (parsed.action === "add_expense") {
      const expense = fallbackParse(transcript, groupId, currentUserId);
      return NextResponse.json({
        action: "add_expense",
        expense: {
          ...expense,
          title: parsed.title ?? expense.title,
          amount: parsed.amount ?? expense.amount,
          currency: parsed.currency ?? expense.currency,
          category: (parsed.category as Expense["category"]) ?? expense.category,
          splitMethod: parsed.splitMethod ?? expense.splitMethod,
          shares: parsed.shares?.length ? parsed.shares : expense.shares,
        },
      });
    }

    return NextResponse.json({
      action: parsed.action ?? "none",
      reply: parsed.action === "insight" ? "Gemini suggests reviewing your latest balances." : "No action taken.",
    });
  } catch (error) {
    console.error("Gemini voice error", error);
    const expense = fallbackParse(transcript, groupId, currentUserId);
    return NextResponse.json({ action: "add_expense", expense });
  }
}
