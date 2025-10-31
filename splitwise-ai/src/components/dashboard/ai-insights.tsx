"use client";

import { useState } from "react";
import { Lightbulb, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { AIInsight } from "@/lib/types";
import { useExpenseStore } from "@/lib/store";
import { toast } from "sonner";

const severityTone: Record<AIInsight["severity"], { label: string; variant: "glass" | "warning" | "danger" | "secondary" }> = {
  low: { label: "Low", variant: "secondary" },
  medium: { label: "Medium", variant: "warning" },
  high: { label: "High", variant: "danger" },
};

interface AIInsightsProps {
  insights: AIInsight[];
  language: string;
}

export function AIInsights({ insights, language }: AIInsightsProps) {
  const [isLoading, setIsLoading] = useState(false);
  const selectedGroupId = useExpenseStore((state) => state.selectedGroupId);
  const pushInsight = useExpenseStore((state) => state.pushInsight);

  const handleGenerateInsight = async () => {
    try {
      setIsLoading(true);
      const response = await fetch("/api/ai/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ groupId: selectedGroupId, language }),
      });
      if (!response.ok) {
        throw new Error("Failed to reach Gemini");
      }
      const payload = await response.json();
      if (payload?.insight) {
        pushInsight(payload.insight);
        toast.success("Gemini shared a new observation", {
          description: payload.insight.summary,
        });
      }
    } catch (error) {
      console.error(error);
      toast.error("Unable to fetch fresh insights", {
        description: "Check your GEMINI_API_KEY or try again soon.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="col-span-1">
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            Gemini Insights
            <Sparkles className="h-4 w-4 text-primary" />
          </CardTitle>
          <CardDescription>Guidance localized to your preferred language.</CardDescription>
        </div>
        <Button variant="glass" size="sm" onClick={handleGenerateInsight} disabled={isLoading}>
          {isLoading ? "Thinking..." : "Refresh"}
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {insights.map((insight) => {
          const tone = severityTone[insight.severity];
          return (
            <div
              key={insight.id}
              className="rounded-3xl border border-white/10 bg-background/80 p-4 shadow-glass backdrop-blur-xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h4 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <Lightbulb className="h-4 w-4 text-primary" />
                    {insight.title}
                  </h4>
                  <p className="mt-2 text-sm text-muted-foreground">{insight.summary}</p>
                </div>
                <Badge variant={tone.variant}>{tone.label}</Badge>
              </div>
              {insight.actions?.length ? (
                <ul className="mt-3 space-y-1 text-xs text-muted-foreground">
                  {insight.actions.map((action) => (
                    <li key={action} className="flex items-center gap-2">
                      <span className="inline-flex h-2 w-2 rounded-full bg-primary/70" />
                      {action}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          );
        })}
        {!insights.length && (
          <div className="rounded-3xl border border-dashed border-white/10 p-6 text-center text-sm text-muted-foreground">
            Request your first Gemini insight to uncover opportunities.
          </div>
        )}
      </CardContent>
    </Card>
  );
}
