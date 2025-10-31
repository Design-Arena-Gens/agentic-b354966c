"use client";

import { useMemo } from "react";
import { useExpenseStore } from "@/lib/store";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Users } from "lucide-react";

export function GroupSelector() {
  const [groups, selectedGroupId, selectGroup] = useExpenseStore((state) => [
    state.groups,
    state.selectedGroupId,
    state.selectGroup,
  ]);

  const options = useMemo(() => groups.map((group) => ({ label: group.name, value: group.id })), [groups]);

  return (
    <div className="flex w-full flex-col gap-3 rounded-3xl border border-white/10 bg-background/70 p-4 shadow-glass backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/20 text-primary">
          <Users className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm font-medium text-muted-foreground">Active group</p>
          <Select value={selectedGroupId ?? undefined} onValueChange={(value) => selectGroup(value)}>
            <SelectTrigger className="mt-1 w-[240px]">
              <SelectValue placeholder="Choose a group" />
            </SelectTrigger>
            <SelectContent>
              {options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <Button variant="glass" size="sm">
        Create Smart Group
      </Button>
    </div>
  );
}
