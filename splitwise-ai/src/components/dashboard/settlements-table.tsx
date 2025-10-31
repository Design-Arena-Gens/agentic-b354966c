"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { Settlement, UserProfile } from "@/lib/types";
import { getUserById, useExpenseStore } from "@/lib/store";
import { toast } from "sonner";

interface SettlementsTableProps {
  settlements: Settlement[];
  users: UserProfile[];
  currency: string;
}

const statusVariant: Record<Settlement["status"], { label: string; variant: "glass" | "success" | "warning" | "danger" }> = {
  pending: { label: "Pending", variant: "warning" },
  completed: { label: "Completed", variant: "success" },
  scheduled: { label: "Scheduled", variant: "glass" },
};

export function SettlementsTable({ settlements, users, currency }: SettlementsTableProps) {
  const updateSettlementStatus = useExpenseStore((state) => state.updateSettlementStatus);

  if (!settlements.length) {
    return (
      <div className="rounded-3xl border border-dashed border-white/10 bg-background/60 p-6 text-center text-sm text-muted-foreground">
        No settlements yet. Run Smart Settle to generate an optimized plan.
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-white/10 bg-background/60 p-6 shadow-glass backdrop-blur-xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold">Settlement Queue</h3>
          <p className="text-sm text-muted-foreground">Gemini curates the minimal number of payments.</p>
        </div>
      </div>
      <div className="mt-4">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>From</TableHead>
              <TableHead>To</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Due</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {settlements.map((settlement) => {
              const fromUser = users.find((user) => user.id === settlement.from) ?? getUserById(settlement.from);
              const toUser = users.find((user) => user.id === settlement.to) ?? getUserById(settlement.to);
              const badge = statusVariant[settlement.status];
              return (
                <TableRow key={settlement.id}>
                  <TableCell className="font-medium text-foreground/90">{fromUser.name}</TableCell>
                  <TableCell className="text-muted-foreground">{toUser.name}</TableCell>
                  <TableCell>
                    <Badge variant={badge.variant}>{badge.label}</Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {settlement.dueDate ? formatDate(settlement.dueDate) : "—"}
                  </TableCell>
                  <TableCell className="text-right font-medium text-foreground">
                    {formatCurrency(settlement.amount, currency)}
                  </TableCell>
                  <TableCell className="text-right">
                    {settlement.status !== "completed" && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          updateSettlementStatus(settlement.id, "completed");
                          toast.success("Marked as settled", {
                            description: `${fromUser.name} paid ${toUser.name} ${formatCurrency(settlement.amount, currency)}`,
                          });
                        }}
                      >
                        Complete
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
