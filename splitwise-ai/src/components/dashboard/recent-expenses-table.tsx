"use client";

import { useMemo } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { Expense, UserProfile } from "@/lib/types";
import { getUserById } from "@/lib/store";

interface RecentExpensesTableProps {
  expenses: Expense[];
  users: UserProfile[];
  currency: string;
}

const categoryPalette: Record<Expense["category"], string> = {
  travel: "bg-secondary/20 text-secondary-foreground",
  food: "bg-primary/15 text-primary",
  lodging: "bg-info/20 text-info",
  transport: "bg-warning/20 text-warning-foreground",
  shopping: "bg-accent/20 text-accent-foreground",
  utilities: "bg-orange-500/20 text-orange-200",
  other: "bg-muted/30 text-muted-foreground",
};

export function RecentExpensesTable({ expenses, users, currency }: RecentExpensesTableProps) {
  const merged = useMemo(() => {
    return expenses.slice(0, 6).map((expense) => {
      const payer = users.find((user) => user.id === expense.paidBy) ?? getUserById(expense.paidBy);
      return {
        ...expense,
        payerName: payer.name,
      };
    });
  }, [expenses, users]);

  return (
    <div className="rounded-3xl border border-white/10 bg-background/60 p-6 shadow-glass backdrop-blur-xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold">Recent Transactions</h3>
          <p className="text-sm text-muted-foreground">Personal and shared expenses sync from Convex instantly.</p>
        </div>
        <Badge variant="glass">Auto-sorted</Badge>
      </div>
      <div className="mt-4">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Expense</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Paid by</TableHead>
              <TableHead>Split</TableHead>
              <TableHead>Date</TableHead>
              <TableHead className="text-right">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {merged.map((expense) => (
              <TableRow key={expense.id}>
                <TableCell className="font-medium text-foreground/90">{expense.title}</TableCell>
                <TableCell>
                  <span
                    className={`inline-flex items-center rounded-xl px-3 py-1 text-xs font-medium uppercase tracking-wide ${categoryPalette[expense.category]}`}
                  >
                    {expense.category}
                  </span>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">{expense.payerName}</TableCell>
                <TableCell>
                  <Badge variant="outline" className="capitalize">
                    {expense.splitMethod}
                  </Badge>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">{formatDate(expense.createdAt)}</TableCell>
                <TableCell className="text-right font-medium text-foreground">
                  {formatCurrency(expense.amount, currency)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
