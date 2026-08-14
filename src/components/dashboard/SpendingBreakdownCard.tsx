import React from "react";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from "recharts";
import { PieChart as PieChartIcon } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "../ui/card";
import { formatCurrency } from "../../lib/format";

export type CategorySlice = { name: string; value: number };

// Categories have no color field in the data model, so slices are assigned
// colors from the existing design-token palette in a fixed rotation instead
// of introducing arbitrary hex values.
const SLICE_COLORS = [
  "var(--color-primary)",
  "var(--color-accent)",
  "var(--color-info)",
  "var(--color-warning)",
  "var(--color-success)",
  "var(--color-danger)",
];

const chartTooltipStyle = {
  background: "var(--color-surface)",
  border: "1px solid var(--color-border)",
  fontSize: 12,
};

const SpendingBreakdownCard: React.FC<{ data: CategorySlice[] }> = ({ data }) => {
  const total = data.reduce((sum, d) => sum + d.value, 0);

  return (
    <Card className="rounded-2xl shadow-md">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary-light text-primary">
            <PieChartIcon className="h-4 w-4" />
          </span>
          Spending Breakdown
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        {data.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted">No spending recorded this month.</p>
        ) : (
          <>
            <div className="relative h-40">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    dataKey="value"
                    nameKey="name"
                    innerRadius="65%"
                    outerRadius="100%"
                    paddingAngle={data.length > 1 ? 2 : 0}
                    stroke="none"
                  >
                    {data.map((entry, index) => (
                      <Cell key={entry.name} fill={SLICE_COLORS[index % SLICE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={chartTooltipStyle}
                    formatter={(value) => formatCurrency(Number(value))}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <p className="text-xl font-bold text-foreground">{formatCurrency(total)}</p>
                <p className="text-xs text-muted">Total spending</p>
              </div>
            </div>
            <div className="mt-4 flex flex-col gap-2">
              {data.map((entry, index) => (
                <div key={entry.name} className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 text-foreground">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: SLICE_COLORS[index % SLICE_COLORS.length] }}
                    />
                    {entry.name}
                  </span>
                  <span className="font-medium text-muted">
                    {total > 0 ? Math.round((entry.value / total) * 100) : 0}%
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default SpendingBreakdownCard;
