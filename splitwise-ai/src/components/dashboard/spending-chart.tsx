"use client";

import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { format } from "date-fns";
import type { TrendDatum } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";
type TooltipPayload = {
  value?: number;
};

interface SpendingChartProps {
  data: TrendDatum[];
  currency: string;
}

export function SpendingChart({ data, currency }: SpendingChartProps) {
  const renderTooltip = ({
    active,
    payload,
    label,
  }: {
    active?: boolean;
    payload?: TooltipPayload[];
    label?: string | number;
  }) => {
    if (!active || !payload?.length || label === undefined) return null;
    const point = payload[0];
    const value = typeof point?.value === "number" ? point.value : Number(point?.value ?? 0);
    return (
      <div className="rounded-2xl border border-white/10 bg-background/90 px-4 py-3 text-xs shadow-xl backdrop-blur">
        <p className="font-semibold text-foreground">{format(new Date(label), "MMM d, yyyy")}</p>
        <p className="mt-1 text-muted-foreground">{formatCurrency(value, currency)}</p>
      </div>
    );
  };

  return (
    <Card className="col-span-1 lg:col-span-2">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-base">Spending Velocity</CardTitle>
          <p className="text-sm text-muted-foreground">
            Gemini correlates daily spend with travel, food, and utilities for predictive budgeting.
          </p>
        </div>
      </CardHeader>
      <CardContent className="h-[320px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 12, left: -30, right: 12 }}>
            <defs>
              <linearGradient id="halo" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.45} />
                <stop offset="80%" stopColor="#06B6D4" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="date"
              tickFormatter={(value) => format(new Date(value), "MMM d")}
              stroke="rgba(255,255,255,0.2)"
              padding={{ left: 12, right: 12 }}
            />
            <YAxis
              stroke="rgba(255,255,255,0.2)"
              tickFormatter={(value) => formatCurrency(value, currency)}
            />
            <Tooltip content={renderTooltip} cursor={{ strokeDasharray: "3 3" }} />
            <Area
              type="monotone"
              dataKey="total"
              stroke="#7C3AED"
              strokeWidth={2.4}
              fill="url(#halo)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
