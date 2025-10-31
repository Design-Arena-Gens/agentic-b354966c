"use client";

import { AlarmClockCheck, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import { toast } from "sonner";

interface AlertBudget {
  id: string;
  label: string;
  spent: number;
  limit: number;
  threshold: number;
  recipients: string[];
}

interface BudgetAlertsPanelProps {
  currency: string;
  budgets: AlertBudget[];
}

export function BudgetAlertsPanel({ currency, budgets }: BudgetAlertsPanelProps) {
  const triggerAlert = async (budget: AlertBudget) => {
    try {
      const response = await fetch("/api/notifications/budget-alert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ budget }),
      });
      if (!response.ok) throw new Error("Alert trigger failed");
      toast.success("Inngest pipeline scheduled", {
        description: `Gemini will notify once ${budget.threshold * 100}% threshold hits.`,
      });
    } catch (error) {
      console.error(error);
      toast.error("Unable to queue alert", {
        description: "Check INNGEST_SIGNING_KEY and RESEND_API_KEY.",
      });
    }
  };

  return (
    <div className="rounded-3xl border border-white/10 bg-background/70 p-5 shadow-glass backdrop-blur-xl">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-2 text-base font-semibold">
            Budget Alerts
            <AlarmClockCheck className="h-4 w-4 text-warning" />
          </h3>
          <p className="text-sm text-muted-foreground">
            Inngest schedules Gemini checks and Resend emails gentle nudges.
          </p>
        </div>
        <Badge variant="glass">Automated</Badge>
      </div>
      <div className="mt-4 space-y-3">
        {budgets.map((budget) => {
          const progress = Number(((budget.spent / budget.limit) * 100).toFixed(1));
          return (
            <div key={budget.id} className="flex flex-col gap-2 rounded-2xl border border-white/10 bg-black/20 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-foreground/90">{budget.label}</p>
                <p className="text-xs text-muted-foreground">
                  {formatCurrency(budget.spent, currency)} of {formatCurrency(budget.limit, currency)} used · Trigger at
                  {" "}
                  {Math.round(budget.threshold * 100)}%
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Badge variant={progress > budget.threshold * 100 ? "warning" : "secondary"}>{progress}%</Badge>
                <Button variant="ghost" size="sm" className="gap-2" onClick={() => triggerAlert(budget)}>
                  <Mail className="h-4 w-4" /> Test Alert
                </Button>
              </div>
            </div>
          );
        })}
        {!budgets.length && (
          <div className="rounded-2xl border border-dashed border-white/10 p-4 text-sm text-muted-foreground">
            Configure a budget inside any group to enable smart nudges.
          </div>
        )}
      </div>
    </div>
  );
}
