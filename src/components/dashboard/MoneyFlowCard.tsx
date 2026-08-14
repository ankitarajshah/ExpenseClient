import React from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LabelList,
} from "recharts";
import { Wallet, TrendingDown, TrendingUp } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "../ui/card";
import { formatCurrency, formatCompactCurrency } from "../../lib/format";

export type MonthFlow = {
  monthLabel: string;
  net: number;
  income: number;
  expense: number;
  isCurrent: boolean;
};

const axisTick = { fontSize: 11, fill: "var(--color-text-muted)" };
const chartTooltipStyle = {
  background: "var(--color-surface)",
  border: "1px solid var(--color-border)",
  fontSize: 12,
};

// Recharts' LabelList only invokes `content` for non-zero values, and the
// `index` it reports counts positions among those rendered labels — not the
// original data array — so it can't be used to look the row back up, and
// this chart type doesn't supply a `payload` either. Matching on the value
// itself (against the known current-month net, passed in from the parent)
// is the reliable option left.
const makeCurrentMonthLabel = (currentNet: number) => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (props: any) => {
    const { x = 0, y = 0, width = 0, value } = props;
    if (Number(value) !== currentNet) return null;
    const cx = Number(x) + Number(width) / 2;
    const text = formatCompactCurrency(Number(value));
    const pillWidth = Math.max(56, text.length * 7);
    return (
      <g>
        <rect
          x={cx - pillWidth / 2}
          y={Number(y) - 30}
          width={pillWidth}
          height={22}
          rx={11}
          fill="var(--color-text)"
        />
        <text
          x={cx}
          y={Number(y) - 19}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={11}
          fontWeight={600}
          fill="var(--color-surface)"
        >
          {text}
        </text>
      </g>
    );
  };
};

const MoneyFlowCard: React.FC<{ data: MonthFlow[] }> = ({ data }) => {
  const current = data.find((d) => d.isCurrent) ?? data[data.length - 1];
  const previous = data[data.indexOf(current) - 1];
  const delta =
    previous && previous.net !== 0
      ? Math.round(((current.net - previous.net) / Math.abs(previous.net)) * 1000) / 10
      : null;
  const isDown = delta !== null && delta < 0;

  return (
    <Card className="rounded-2xl shadow-md lg:col-span-2">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary-light text-primary">
            <Wallet className="h-4 w-4" />
          </span>
          Money Flow
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="mb-4 flex items-baseline gap-3">
          <p className="text-2xl font-bold text-foreground">{formatCurrency(current?.net ?? 0)}</p>
          {delta !== null && (
            <span
              className={`inline-flex items-center gap-0.5 text-xs font-semibold ${
                isDown ? "text-danger" : "text-success"
              }`}
            >
              {isDown ? <TrendingDown className="h-3.5 w-3.5" /> : <TrendingUp className="h-3.5 w-3.5" />}
              {Math.abs(delta)}% vs last month
            </span>
          )}
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 28 }}>
              <defs>
                <linearGradient id="moneyFlowGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-primary)" />
                  <stop offset="100%" stopColor="var(--color-accent)" />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
              <XAxis dataKey="monthLabel" tick={axisTick} axisLine={false} tickLine={false} />
              <YAxis
                tick={axisTick}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => formatCompactCurrency(v)}
              />
              <Tooltip
                contentStyle={chartTooltipStyle}
                formatter={(value) => formatCurrency(Number(value))}
              />
              <Bar dataKey="net" radius={[6, 6, 0, 0]}>
                {data.map((entry) => (
                  <Cell
                    key={entry.monthLabel}
                    fill={entry.isCurrent ? "url(#moneyFlowGradient)" : "var(--color-border-strong)"}
                  />
                ))}
                <LabelList dataKey="net" content={makeCurrentMonthLabel(current?.net ?? NaN)} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
};

export default MoneyFlowCard;
