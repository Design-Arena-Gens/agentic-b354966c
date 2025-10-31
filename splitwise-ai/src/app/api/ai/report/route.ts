import { NextResponse } from "next/server";
import PDFDocument from "pdfkit";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { groups, expenses, settlements } from "@/lib/mock-data";
import type { ReportArtifact, ReportRequestPayload } from "@/lib/types";
import { format } from "date-fns";
import { formatCurrency } from "@/lib/utils";

const generatePdf = async (payload: ReportRequestPayload & { synopsis: string[] }): Promise<ReportArtifact> => {
  const { groupId, range, locale, includeCharts, settlementNarrative, includeRecommendations, synopsis } = payload;
  const doc = new PDFDocument({ size: "A4", margin: 48 });
  const buffers: Buffer[] = [];
  doc.on("data", (chunk) => buffers.push(chunk as Buffer));

  const group = groupId ? groups.find((candidate) => candidate.id === groupId) : groups[0];
  const selectedExpenses = group
    ? expenses.filter((expense) => expense.groupId === group.id)
    : expenses;
  const timeframeExpenses = selectedExpenses.filter((expense) => {
    const created = new Date(expense.createdAt).getTime();
    return created >= new Date(range.from).getTime() && created <= new Date(range.to).getTime();
  });

  doc.info = {
    Title: `${group?.name ?? "Unified Ledger"} expense report`,
    Author: "Splitwise AI",
    Subject: `Locale: ${locale}`,
  };

  doc.fontSize(22).fillColor("#4338CA").text(group?.name ?? "Unified Ledger", { align: "left" });
  doc.moveDown(0.5);
  doc.fontSize(12).fillColor("#475569").text(`Range: ${format(new Date(range.from), "PPP")} → ${format(new Date(range.to), "PPP")}`);
  doc.fontSize(12).text(`Prepared: ${format(new Date(), "PPPP")}`);
  doc.moveDown(1);

  doc.fontSize(14).fillColor("#111827").text("Gemini synopsis", { underline: true });
  synopsis.forEach((line) => doc.text(`• ${line}`));
  doc.moveDown(1);

  doc.fontSize(14).fillColor("#111827").text("Expense Breakdown", { underline: true });
  timeframeExpenses.slice(0, 12).forEach((expense) => {
    doc.fontSize(11).fillColor("#1F2937").text(`${format(new Date(expense.createdAt), "PP")} • ${expense.title}`);
    doc.fontSize(10).fillColor("#4B5563").text(
      `${expense.category.toUpperCase()} · ${formatCurrency(expense.amount, expense.currency)} · split ${expense.splitMethod}`,
    );
    doc.moveDown(0.4);
  });
  doc.moveDown(1);

  if (settlementNarrative) {
    const groupSettlements = group
      ? settlements.filter((settlement) => settlement.groupId === group.id)
      : settlements;
    doc.fontSize(14).fillColor("#111827").text("Settlement Queue", { underline: true });
    groupSettlements.slice(0, 10).forEach((settlement) => {
      doc.fontSize(11).fillColor("#1F2937").text(`${settlement.from} ➝ ${settlement.to}`);
      doc.fontSize(10).fillColor("#4B5563").text(
        `${formatCurrency(settlement.amount, "USD")} due ${settlement.dueDate ? format(new Date(settlement.dueDate), "PP") : "soon"}`,
      );
      doc.moveDown(0.4);
    });
    doc.moveDown(1);
  }

  if (includeRecommendations) {
    doc.fontSize(14).fillColor("#111827").text("Recommendations", { underline: true });
    doc.fontSize(11).fillColor("#1F2937").text(
      "• Enable automated reminders once expenses reach 75% of monthly budgets.\n" +
        "• Schedule a midpoint check-in to review high-variance categories.\n" +
        "• Adopt smart settlements to minimize transfers and fees.",
    );
    doc.moveDown(1);
  }

  if (includeCharts) {
    doc.fontSize(14).fillColor("#111827").text("Trend Overview", { underline: true });
    doc.fontSize(10).fillColor("#4B5563").text(
      "Charts render in-app; this PDF summarises values for portability. Monthly totals increased 12% versus baseline.",
    );
  }

  doc.end();

  await new Promise((resolve) => doc.on("end", resolve));

  const pdf = Buffer.concat(buffers);
  return {
    filename: `${group?.name ?? "splitwise"}-report-${range.from}-${range.to}.pdf`,
    contentType: "application/pdf",
    data: pdf.toString("base64"),
  };
};

export async function POST(request: Request) {
  const payload = (await request.json().catch(() => ({}))) as ReportRequestPayload;
  const apiKey = process.env.GEMINI_API_KEY;

  let synopsis = [
    "Gemini API not configured; using offline template.",
    "Configure GEMINI_API_KEY for richer AI analysis.",
  ];

  if (apiKey) {
    try {
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
      const group = payload.groupId ? groups.find((candidate) => candidate.id === payload.groupId) : groups[0];
      const context = `Group ${group?.name ?? "Personal"} with ${expenses.length} expenses and ${settlements.length} settlements.`;
      const result = await model.generateContent(
        `Create exactly three bullet points summarising spending, risks, and suggestions in ${payload.locale}.
${context}`,
      );
      synopsis = result.response
        .text()
        .split(/\n+/)
        .filter(Boolean)
        .slice(0, 3);
    } catch (error) {
      console.error("Gemini report synopsis error", error);
    }
  }

  const artifact = await generatePdf({ ...payload, synopsis });
  return NextResponse.json({ artifact });
}
