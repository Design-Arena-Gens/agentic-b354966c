import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const { image } = body as { image?: string };

  if (!image) {
    return NextResponse.json({ error: "Missing image" }, { status: 400 });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({
      expense: {
        title: "Receipt dinner",
        amount: 128.4,
        currency: "USD",
        category: "food",
        description: "Placeholder extracted from offline mode.",
      },
    });
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    const result = await model.generateContent([
      {
        inlineData: {
          data: image,
          mimeType: "image/png",
        },
      },
      {
        text: `Extract merchant, total amount, currency, tax, and a short description from this receipt. Respond as JSON with keys title, amount, currency, category, description.`,
      },
    ]);

    const response = result.response.text();
    const parsed = JSON.parse(response || "{}");

    return NextResponse.json({ expense: parsed });
  } catch (error) {
    console.error("Gemini receipt error", error);
    return NextResponse.json({
      expense: {
        title: "Receipt expense",
        amount: 0,
        currency: "USD",
        category: "other",
      },
    });
  }
}
