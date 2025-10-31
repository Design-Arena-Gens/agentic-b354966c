"use client";

import { useMemo, useState } from "react";
import { useExpenseStore, computeBalances, selectGroupById, selectExpensesForGroup, selectInsightsForGroup, selectSettlementsForGroup, suggestSettlements } from "@/lib/store";
import { formatCurrency } from "@/lib/utils";
import { StatsOverview } from "@/components/dashboard/stats-overview";
import { GroupSelector } from "@/components/dashboard/group-selector";
import { SpendingChart } from "@/components/dashboard/spending-chart";
import { RecentExpensesTable } from "@/components/dashboard/recent-expenses-table";
import { SettlementsTable } from "@/components/dashboard/settlements-table";
import { AIInsights } from "@/components/dashboard/ai-insights";
import { ChatAssistant } from "@/components/dashboard/chat-assistant";
import { VoicePanel } from "@/components/dashboard/voice-panel";
import { BudgetAlertsPanel } from "@/components/dashboard/budget-alerts-panel";
import { ReportGenerator } from "@/components/dashboard/report-generator";
import { SmartSettlement } from "@/components/dashboard/smart-settlement";
import { LanguageSwitcher } from "@/components/dashboard/language-switcher";
import { AddExpenseDialog } from "@/components/dashboard/add-expense-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { BellRing, CalendarDays } from "lucide-react";
import { format } from "date-fns";

export function DashboardRoot() {
  const state = useExpenseStore();
  const {
    selectedGroupId,
    trendData,
    currentUser,
    users,
    language,
  } = state;

  const group = selectGroupById(state, selectedGroupId);
  const expenses = selectExpensesForGroup(state, selectedGroupId);
  const settlements = selectSettlementsForGroup(state, selectedGroupId);
  const insights = selectInsightsForGroup(state, selectedGroupId);
  const balances = computeBalances(state, selectedGroupId);
  const optimized = useMemo(() => suggestSettlements(state, selectedGroupId), [state, selectedGroupId]);

  const currency = group?.budgets?.[0]?.limit ? currentUser.preferredCurrency : currentUser.preferredCurrency;

  const [now] = useState(() => Date.now());

  const totalSpendMonth = useMemo(() => {
    const cutoff = now - 1000 * 60 * 60 * 24 * 30;
    return expenses.reduce((acc, expense) => {
      const createdAt = new Date(expense.createdAt).getTime();
      return createdAt >= cutoff ? acc + expense.amount : acc;
    }, 0);
  }, [expenses, now]);

  const currentBalance = balances.find((balance) => balance.userId === currentUser.id)?.balance ?? 0;

  const outstandingDebt = useMemo(
    () =>
      settlements
        .filter((settlement) => settlement.status !== "completed")
        .reduce((acc, settlement) => acc + settlement.amount, 0),
    [settlements],
  );

  const aiConfidence = useMemo(() => Math.min(99, Math.round(82 + expenses.length * 0.6)), [expenses.length]);

  const budgetStats = group?.budgets?.map((budget) => {
    const spent = expenses
      .filter((expense) => !budget.category || expense.category === budget.category)
      .reduce((acc, expense) => acc + expense.amount, 0);
    return {
      id: budget.id,
      label: budget.category ? `${budget.category} budget` : `${group.name} budget`,
      spent,
      limit: budget.limit,
      period: budget.period,
      threshold: budget.alertThreshold,
      recipients: group.members,
    };
  }) ?? [];

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-8 px-5 py-10">
      <header className="rounded-3xl border border-white/10 bg-background/70 p-6 shadow-glass backdrop-blur-xl">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-muted-foreground">Splitwise AI Clone</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Collaborative finance, reimagined</h1>
            <p className="mt-3 text-sm text-muted-foreground">
              Powered by Convex real-time data, Clerk authentication, Gemini intelligence, Inngest automations, and Resend outreach.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <LanguageSwitcher />
            <Button variant="glass" size="sm" className="gap-2">
              <BellRing className="h-4 w-4" />
              Inbox
            </Button>
            <Avatar className="h-11 w-11">
              <AvatarImage src={currentUser.avatarUrl} alt={currentUser.name} />
              <AvatarFallback>{currentUser.name.slice(0, 2).toUpperCase()}</AvatarFallback>
            </Avatar>
          </div>
        </div>
        <Separator className="my-6 border-border/60" />
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <GroupSelector />
          <div className="flex items-center gap-3">
            <div className="rounded-2xl border border-white/10 bg-black/20 px-4 py-2 text-sm text-muted-foreground">
              <CalendarDays className="mr-2 inline h-4 w-4" />
              Today · {format(new Date(), "MMM d, yyyy")}
            </div>
            <AddExpenseDialog />
          </div>
        </div>
      </header>

      <StatsOverview
        currency={currency}
        totalSpendMonth={totalSpendMonth}
        netBalance={currentBalance}
        outstandingDebt={outstandingDebt}
        aiConfidence={aiConfidence}
        budgets={budgetStats.map((budget) => ({
          id: budget.id,
          label: budget.label,
          spent: budget.spent,
          limit: budget.limit,
          period: budget.period,
        }))}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <SpendingChart data={trendData} currency={currency} />
        <SmartSettlement settlements={optimized} users={users} currency={currency} />
        <AIInsights insights={insights} language={language} />
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3 space-y-6">
          <RecentExpensesTable expenses={expenses} users={users} currency={currency} />
          <SettlementsTable settlements={settlements} users={users} currency={currency} />
        </div>
        <div className="lg:col-span-2 space-y-6">
          <ChatAssistant language={language} groupId={selectedGroupId} />
          <VoicePanel />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <BudgetAlertsPanel currency={currency} budgets={budgetStats} />
        <ReportGenerator />
        <div className="rounded-3xl border border-white/10 bg-background/70 p-5 text-sm text-muted-foreground shadow-glass backdrop-blur-xl">
          <h3 className="text-base font-semibold text-foreground">Balances snapshot</h3>
          <p className="mt-1 text-xs text-muted-foreground">Updated in real-time by Convex streaming.</p>
          <div className="mt-4 space-y-3">
            {balances.map((balance) => {
              const user = users.find((user) => user.id === balance.userId);
              const positive = balance.balance >= 0;
              return (
                <div key={balance.userId} className="flex items-center justify-between rounded-2xl border border-white/10 bg-black/20 px-4 py-3">
                  <div>
                    <p className="text-sm font-medium text-foreground/90">{user?.name ?? balance.userId}</p>
                    <p className="text-xs text-muted-foreground">{user?.email}</p>
                  </div>
                  <Badge variant={positive ? "success" : "danger"}>
                    {positive ? "+" : ""}
                    {formatCurrency(balance.balance, currency)}
                  </Badge>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
