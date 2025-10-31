"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import type { ReportArtifact } from "@/lib/types";
import { useExpenseStore } from "@/lib/store";
import { FileText, Loader2 } from "lucide-react";

export function ReportGenerator() {
  const selectedGroupId = useExpenseStore((state) => state.selectedGroupId);
  const recordReport = useExpenseStore((state) => state.recordReport);
  const [includeCharts, setIncludeCharts] = useState(true);
  const [includeRecommendations, setIncludeRecommendations] = useState(true);
  const [settlementNarrative, setSettlementNarrative] = useState(true);
  const [range, setRange] = useState({ from: "", to: "" });
  const [isGenerating, setIsGenerating] = useState(false);

  const generateReport = async () => {
    try {
      if (!range.from || !range.to) {
        toast.error("Pick a date range");
        return;
      }
      setIsGenerating(true);
      const response = await fetch("/api/ai/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          groupId: selectedGroupId,
          range,
          locale: navigator.language ?? "en-US",
          includeCharts,
          settlementNarrative,
          includeRecommendations,
        }),
      });
      if (!response.ok) throw new Error("Report generation failed");
      const payload: { artifact: ReportArtifact } = await response.json();
      recordReport(payload.artifact);

      const link = document.createElement("a");
      link.href = `data:${payload.artifact.contentType};base64,${payload.artifact.data}`;
      link.download = payload.artifact.filename;
      link.click();
      toast.success("Report ready", {
        description: `${payload.artifact.filename} downloaded.`,
      });
    } catch (error) {
      console.error(error);
      toast.error("Gemini PDF offline", {
        description: "Ensure GEMINI_API_KEY is configured.",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="rounded-3xl border border-white/10 bg-background/70 p-5 shadow-glass backdrop-blur-xl">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="flex items-center gap-2 text-base font-semibold">
            Auto Report Generator
            <FileText className="h-4 w-4 text-primary" />
          </h3>
          <p className="text-sm text-muted-foreground">Gemini composes PDF summaries with charts and settlement logs.</p>
        </div>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="report-from" tone="contrast">
            From
          </Label>
          <Input
            id="report-from"
            type="date"
            value={range.from}
            onChange={(event) => setRange((prev) => ({ ...prev, from: event.target.value }))}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="report-to" tone="contrast">
            To
          </Label>
          <Input
            id="report-to"
            type="date"
            value={range.to}
            onChange={(event) => setRange((prev) => ({ ...prev, to: event.target.value }))}
          />
        </div>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="flex items-center justify-between rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-muted-foreground">
          Include charts
          <Switch checked={includeCharts} onCheckedChange={setIncludeCharts} />
        </label>
        <label className="flex items-center justify-between rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-muted-foreground">
          Settlement narrative
          <Switch checked={settlementNarrative} onCheckedChange={setSettlementNarrative} />
        </label>
        <label className="flex items-center justify-between rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm text-muted-foreground">
          Recommendations
          <Switch checked={includeRecommendations} onCheckedChange={setIncludeRecommendations} />
        </label>
      </div>
      <div className="mt-5 flex justify-end">
        <Button onClick={generateReport} disabled={isGenerating} className="min-w-[160px]">
          {isGenerating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          {isGenerating ? "Compiling" : "Generate PDF"}
        </Button>
      </div>
    </div>
  );
}
