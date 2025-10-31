"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useExpenseStore, selectGroupById } from "@/lib/store";
import { formatCurrency } from "@/lib/utils";
import type { SplitMethod } from "@/lib/types";
import { toast } from "sonner";
import { Camera } from "lucide-react";

const categories = ["travel", "food", "lodging", "transport", "shopping", "utilities", "other"] as const;

const schema = z.object({
  title: z.string().min(2, "Required"),
  description: z.string().optional(),
  amount: z.number().positive(),
  category: z.enum(categories),
  paidBy: z.string(),
  currency: z.string().min(1, "Currency required"),
});

type FormValues = z.infer<typeof schema>;

type ShareState = Record<string, { percentage: number; amount: number }>;

export function AddExpenseDialog() {
  const addExpense = useExpenseStore((state) => state.addExpense);
  const selectedGroupId = useExpenseStore((state) => state.selectedGroupId);
  const state = useExpenseStore();
  const group = selectGroupById(state, selectedGroupId);
  const [open, setOpen] = useState(false);
  const [splitMethod, setSplitMethod] = useState<SplitMethod>("equal");
  const [shares, setShares] = useState<ShareState>({});
  const [isProcessingReceipt, setIsProcessingReceipt] = useState(false);

  const members = useMemo(() => (group ? group.members : state.users.map((user) => user.id)), [group, state.users]);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: "",
      description: "",
      amount: 0,
      category: "other",
      paidBy: group?.members[0] ?? state.currentUser.id,
      currency: state.currentUser.preferredCurrency,
    },
  });

  useEffect(() => {
    if (!members.length) return;
    const equalShare = Number((100 / members.length).toFixed(2));
    const baseShares: ShareState = {};
    members.forEach((member) => {
      baseShares[member] = {
        percentage: equalShare,
        amount: 0,
      };
    });
    setShares(baseShares);
  }, [members]);

  const handleSubmit = (values: FormValues) => {
    if (!group) {
      toast.error("No group selected");
      return;
    }

    const base = {
      groupId: group.id,
      title: values.title,
      description: values.description,
      category: values.category,
      amount: values.amount,
      currency: values.currency,
      paidBy: values.paidBy,
      splitMethod,
      receipts: [],
      shares: [] as { userId: string; percentage?: number; amount?: number }[],
    };

    if (splitMethod === "equal") {
      base.shares = members.map((userId) => ({ userId }));
    } else if (splitMethod === "percentage") {
      const total = Object.values(shares).reduce((acc, next) => acc + next.percentage, 0);
      if (Math.round(total) !== 100) {
        toast.error("Percentages must add up to 100%", {
          description: `Current total ${total.toFixed(2)}%`,
        });
        return;
      }
      base.shares = members.map((userId) => ({ userId, percentage: shares[userId]?.percentage ?? 0 }));
    } else {
      const total = Object.values(shares).reduce((acc, next) => acc + next.amount, 0);
      if (Number(total.toFixed(2)) !== Number(values.amount.toFixed(2))) {
        toast.error("Exact amounts must match the total", {
          description: `Currently ${formatCurrency(total, values.currency)}`,
        });
        return;
      }
      base.shares = members.map((userId) => ({ userId, amount: shares[userId]?.amount ?? 0 }));
    }

    const created = addExpense(base);
    toast.success("Expense added", {
      description: `${created.title} recorded for ${formatCurrency(created.amount, created.currency)}`,
    });
    form.reset();
    setSplitMethod("equal");
    setOpen(false);
  };

  const handleProcessReceipt = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      setIsProcessingReceipt(true);
      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      let binary = "";
      bytes.forEach((byte) => {
        binary += String.fromCharCode(byte);
      });
      const base64 = typeof window !== "undefined" ? window.btoa(binary) : "";
      const response = await fetch("/api/ai/receipt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: base64 }),
      });
      if (!response.ok) throw new Error("Receipt extraction failed");
      const payload = await response.json();
      if (payload.expense) {
        form.reset({
          title: payload.expense.title ?? form.getValues("title"),
          description: payload.expense.description ?? "",
          amount: payload.expense.amount ?? 0,
          category: payload.expense.category ?? "other",
          paidBy: form.getValues("paidBy"),
          currency: payload.expense.currency ?? state.currentUser.preferredCurrency,
        });
        toast.success("Receipt parsed", {
          description: "Review fields before saving.",
        });
      }
    } catch (error) {
      console.error(error);
      toast.error("Gemini Vision offline", {
        description: "Configure GEMINI_API_KEY to enable OCR.",
      });
    } finally {
      setIsProcessingReceipt(false);
    }
  };

  const renderShares = () => {
    if (splitMethod === "equal") {
      return (
        <p className="rounded-2xl border border-dashed border-white/10 px-4 py-3 text-sm text-muted-foreground">
          Gemini will even out the split automatically.
        </p>
      );
    }

    return (
      <div className="space-y-3">
        {members.map((memberId) => {
          const user = state.users.find((user) => user.id === memberId);
          return (
            <div key={memberId} className="grid grid-cols-[1fr_auto] items-center gap-3">
              <div>
                <p className="text-sm font-medium text-foreground/90">{user?.name ?? memberId}</p>
                <p className="text-xs text-muted-foreground">{user?.email}</p>
              </div>
              {splitMethod === "percentage" ? (
                <Input
                  type="number"
                  min={0}
                  max={100}
                  step="0.1"
                  value={shares[memberId]?.percentage ?? 0}
                  onChange={(event) =>
                    setShares((prev) => ({
                      ...prev,
                      [memberId]: {
                        ...(prev[memberId] ?? { percentage: 0, amount: 0 }),
                        percentage: Number(event.target.value),
                      },
                    }))
                  }
                />
              ) : (
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  value={shares[memberId]?.amount ?? 0}
                  onChange={(event) =>
                    setShares((prev) => ({
                      ...prev,
                      [memberId]: {
                        ...(prev[memberId] ?? { percentage: 0, amount: 0 }),
                        amount: Number(event.target.value),
                      },
                    }))
                  }
                />
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="default" className="gap-2 rounded-2xl px-5 py-2">
          + Add expense
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Log a new expense</DialogTitle>
          <DialogDescription>
            Store receipts, choose a split strategy, and sync to Convex instantly.
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={form.handleSubmit((values) => handleSubmit({ ...values, amount: Number(values.amount) }))}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label tone="contrast">Title</Label>
              <Input {...form.register("title")} placeholder="e.g. Sushi dinner" />
            </div>
            <div className="space-y-2">
              <Label tone="contrast">Amount</Label>
              <Input
                type="number"
                step="0.01"
                {...form.register("amount", { valueAsNumber: true })}
                placeholder="120"
              />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label tone="contrast">Category</Label>
              <Select
                value={form.watch("category")}
                onValueChange={(value) => form.setValue("category", value as FormValues["category"])}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category} value={category} className="capitalize">
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label tone="contrast">Paid by</Label>
              <Select
                value={form.watch("paidBy")}
                onValueChange={(value) => form.setValue("paidBy", value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {members.map((memberId) => {
                    const user = state.users.find((user) => user.id === memberId);
                    return (
                      <SelectItem key={memberId} value={memberId}>
                        {user?.name ?? memberId}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label tone="contrast">Description</Label>
            <Textarea {...form.register("description")} rows={3} placeholder="Add context or notes" />
          </div>
          <Tabs value={splitMethod} onValueChange={(value) => setSplitMethod(value as SplitMethod)}>
            <TabsList className="w-full">
              <TabsTrigger value="equal">Equal</TabsTrigger>
              <TabsTrigger value="percentage">Percentage</TabsTrigger>
              <TabsTrigger value="exact">Exact</TabsTrigger>
            </TabsList>
            <TabsContent value="equal">{renderShares()}</TabsContent>
            <TabsContent value="percentage">{renderShares()}</TabsContent>
            <TabsContent value="exact">{renderShares()}</TabsContent>
          </Tabs>
          <div className="flex flex-col gap-2 rounded-2xl border border-dashed border-white/10 p-3 text-sm">
            <Label tone="contrast" className="flex items-center gap-2">
              <Camera className="h-4 w-4" /> Receipt scanner
            </Label>
            <input
              type="file"
              accept="image/*"
              disabled={isProcessingReceipt}
              onChange={handleProcessReceipt}
            />
          </div>
          <div className="flex justify-end gap-3">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save expense</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
