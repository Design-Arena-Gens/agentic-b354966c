"use client";

import { TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";

interface BudgetStat {
  id: string;
  label: string;
  spent: number;
  limit: number;
  period: string;
}

interface StatsOverviewProps {
  currency: string;
  totalSpendMonth: number;
  netBalance: number;
  outstandingDebt: number;
  aiConfidence: number;
  budgets: BudgetStat[];
}

export function StatsOverview({
  currency,
  totalSpendMonth,
  netBalance,
  outstandingDebt,
  aiConfidence,
  budgets,
}: StatsOverviewProps) {
  const balancePositive = netBalance >= 0;

  return (
    <div className="grid gap-6 lg:grid-cols-4">
      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
            Monthly Spend
            <Badge variant="glass" className="text-xs">Real-time</Badge>
          </CardTitle>
          <CardDescription className="text-muted-foreground">
            Aggregated across personal and shared groups. Updated instantly via Convex.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex items-end justify-between gap-6">
          <div>
            <p className="text-4xl font-semibold tracking-tight sm:text-5xl">
              {formatCurrency(totalSpendMonth, currency)}
            </p>
            <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
              <TrendingUp className="h-4 w-4 text-secondary" />
              12.4% improvement vs last month after Gemini suggestions
            </p>
          </div>
          <div className="flex flex-col items-end gap-2 text-sm text-muted-foreground">
            <span>AI Confidence</span>
            <div className="flex items-center gap-2 text-foreground">
              <Progress value={aiConfidence} className="h-2 w-[140px]" />
              <span className="text-sm font-semibold">{aiConfidence}%</span>
            </div>
            <p className="text-xs opacity-75">Gemini monitors data quality & anomalies.</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            Net Settlement
            {balancePositive ? (
              <TrendingUp className="h-4 w-4 text-success" />
            ) : (
              <TrendingDown className="h-4 w-4 text-destructive" />
            )}
          </CardTitle>
          <CardDescription>
            What you receive after all debts settle.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-3xl font-semibold tracking-tight">
            {formatCurrency(netBalance, currency)}
          </p>
          <p className="mt-3 text-xs text-muted-foreground">
            Includes optimized Gemini settlement paths.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            Outstanding
            <Wallet className="h-4 w-4 text-warning" />
          </CardTitle>
          <CardDescription>Pending debts across active groups.</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-3xl font-semibold tracking-tight text-warning">
            {formatCurrency(outstandingDebt, currency)}
          </p>
          <p className="mt-3 text-xs text-muted-foreground">
            Gemini will nudge members once 75% of alert thresholds hit.
          </p>
        </CardContent>
      </Card>

      <Card className="lg:col-span-4">
        <CardHeader>
          <CardTitle className="text-base">Live Budget Guardrails</CardTitle>
          <CardDescription className="text-sm text-muted-foreground">
            Inngest automation watches the budgets below and Resend delivers alerts as limits approach.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {budgets.map((budget) => {
            const progress = Math.min(100, Number(((budget.spent / budget.limit) * 100).toFixed(1)));
            return (
              <div key={budget.id} className="rounded-2xl border border-white/10 bg-background/60 p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-semibold text-foreground/90">{budget.label}</p>
                    <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                      {budget.period}
                    </p>
                  </div>
                  <Badge variant={progress > 85 ? "warning" : "secondary"}>
                    {progress}%
                  </Badge>
                </div>
                <div className="mt-4 space-y-2">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Spent</span>
                    <span>{formatCurrency(budget.spent, currency)}</span>
                  </div>
                  <Progress value={progress} className="h-2" />
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>Limit</span>
                    <span>{formatCurrency(budget.limit, currency)}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
