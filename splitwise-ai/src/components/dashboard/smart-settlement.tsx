"use client";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/utils";
import type { Settlement, UserProfile } from "@/lib/types";
import { useExpenseStore, getUserById } from "@/lib/store";
import { Handshake } from "lucide-react";
import { toast } from "sonner";

interface SmartSettlementProps {
  settlements: Settlement[];
  users: UserProfile[];
  currency: string;
}

export function SmartSettlement({ settlements, users, currency }: SmartSettlementProps) {
  const addSettlement = useExpenseStore((state) => state.addSettlement);

  const applyPlan = () => {
    if (!settlements.length) {
      toast.info("No actions needed", {
        description: "Gemini confirmed the group is balanced.",
      });
      return;
    }
    settlements.forEach((settlement) =>
      addSettlement({
        groupId: settlement.groupId,
        from: settlement.from,
        to: settlement.to,
        amount: settlement.amount,
        status: settlement.status,
        dueDate: settlement.dueDate,
        note: settlement.note,
      }),
    );
    toast.success("Settlement plan queued", {
      description: "Reminders will be scheduled via Inngest & Resend.",
    });
  };

  return (
    <div className="rounded-3xl border border-white/10 bg-background/70 p-5 shadow-glass backdrop-blur-xl">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-base font-semibold">
            Smart Settlement
            <Handshake className="h-4 w-4 text-success" />
          </h3>
          <p className="text-sm text-muted-foreground">
            Gemini minimizes transactions and predicts who should settle with whom.
          </p>
        </div>
        <Badge variant="glass">Optimization</Badge>
      </div>
      <div className="mt-4 space-y-3">
        {settlements.map((settlement) => {
          const fromUser = users.find((user) => user.id === settlement.from) ?? getUserById(settlement.from);
          const toUser = users.find((user) => user.id === settlement.to) ?? getUserById(settlement.to);
          return (
            <div key={settlement.id} className="rounded-2xl border border-white/10 bg-black/20 p-4 text-sm">
              <p className="font-medium text-foreground/90">
                {fromUser.name} ➝ {toUser.name}
              </p>
              <p className="text-xs text-muted-foreground">
                Due {settlement.dueDate ? new Date(settlement.dueDate).toLocaleDateString() : "soon"}
              </p>
              <p className="mt-2 text-lg font-semibold text-success">
                {formatCurrency(settlement.amount, currency)}
              </p>
            </div>
          );
        })}
        {!settlements.length && (
          <div className="rounded-2xl border border-dashed border-white/10 p-4 text-sm text-muted-foreground">
            Everyone is balanced. Gemini will alert you if the status changes.
          </div>
        )}
      </div>
      <div className="mt-4 flex justify-end">
        <Button variant="glass" onClick={applyPlan}>
          Apply plan
        </Button>
      </div>
    </div>
  );
}
