import React from "react";
import { TrendingUp } from "lucide-react";
import { Card, CardContent } from "./ui/card";

// The gradient badge (primary tone) uses white icon-on-color safely because
// both stops stay mid-saturation in dark mode too. The other tones deliberately
// keep the pale-bg/solid-icon pairing instead of a solid fill — their DEFAULT
// tokens turn light/pastel in dark theme (e.g. warning becomes a bright
// yellow), so a solid fill with a white icon on top would lose contrast there.
export const STAT_TILE_TONES = {
  primary: {
    badge: "bg-gradient-to-br from-primary to-accent text-on-primary",
    border: "border-t-primary",
  },
  info: { badge: "bg-info-bg text-info", border: "border-t-info" },
  warning: { badge: "bg-warning-bg text-warning", border: "border-t-warning" },
  danger: { badge: "bg-danger-bg text-danger", border: "border-t-danger" },
  success: { badge: "bg-success-bg text-success", border: "border-t-success" },
} as const;

export type StatTileTone = keyof typeof STAT_TILE_TONES;

export const StatTile: React.FC<{
  label: string;
  value: string | number;
  icon: React.ElementType;
  tone?: StatTileTone;
  trend?: string;
  trendTone?: "success" | "danger";
}> = ({ label, value, icon: Icon, tone = "primary", trend, trendTone = "success" }) => (
  <Card className={`rounded-2xl border-t-4 shadow-md ${STAT_TILE_TONES[tone].border}`}>
    <CardContent className="flex items-center gap-4 p-6">
      <div
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${STAT_TILE_TONES[tone].badge}`}
      >
        <Icon className="h-6 w-6" />
      </div>
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-muted">{label}</p>
        <div className="flex items-center gap-2">
          <p className="text-2xl font-bold text-foreground">{value}</p>
          {trend && (
            <span
              className={`inline-flex items-center gap-0.5 rounded-pill px-1.5 py-0.5 text-[11px] font-semibold ${
                trendTone === "success" ? "bg-success-bg text-success" : "bg-danger-bg text-danger"
              }`}
            >
              <TrendingUp className={`h-3 w-3 ${trendTone === "danger" ? "rotate-90" : ""}`} />
              {trend}
            </span>
          )}
        </div>
      </div>
    </CardContent>
  </Card>
);
