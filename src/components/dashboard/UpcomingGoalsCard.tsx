import React from "react";
import { Target, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Card, CardHeader, CardTitle, CardContent } from "../ui/card";
import { Badge } from "../ui/badge";
import { formatCurrency } from "../../lib/format";

export type UpcomingGoal = {
  id: string;
  name: string;
  targetAmount: number;
  contributed: number;
  targetDate: string;
  daysLeft: number;
};

const dueBadgeVariant = (daysLeft: number): "danger" | "warning" | "outline" => {
  if (daysLeft < 0) return "danger";
  if (daysLeft <= 14) return "warning";
  return "outline";
};

const dueLabel = (daysLeft: number): string => {
  if (daysLeft < 0) return "Overdue";
  if (daysLeft === 0) return "Due today";
  return `${daysLeft}d left`;
};

// The reference dashboard has a "Bill & Payment" card, but this app has no
// bills/subscriptions concept anywhere in the data model — showing that
// would mean inventing numbers. Goals with a target date are the closest
// real equivalent: an amount due by a date, same visual slot.
const UpcomingGoalsCard: React.FC<{ goals: UpcomingGoal[] }> = ({ goals }) => (
  <Card className="rounded-2xl shadow-md">
    <CardHeader className="flex flex-row items-center justify-between">
      <CardTitle className="flex items-center gap-2 text-base">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary-light text-primary">
          <Target className="h-4 w-4" />
        </span>
        Upcoming Goals
      </CardTitle>
    </CardHeader>
    <CardContent className="pt-0">
      {goals.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted">No goals with a target date yet.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {goals.map((goal) => (
            <Link
              key={goal.id}
              to="/goals"
              className="flex items-center gap-3 rounded-xl border border-border p-3 transition-colors duration-base hover:bg-surface-alt"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary">
                <Target className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">{goal.name}</p>
                <p className="text-xs text-muted">
                  {new Date(goal.targetDate).toLocaleDateString()}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <span className="text-sm font-semibold text-foreground">
                  {formatCurrency(goal.contributed)}
                  <span className="text-muted"> / {formatCurrency(goal.targetAmount)}</span>
                </span>
                <Badge variant={dueBadgeVariant(goal.daysLeft)}>{dueLabel(goal.daysLeft)}</Badge>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-muted" />
            </Link>
          ))}
        </div>
      )}
    </CardContent>
  </Card>
);

export default UpcomingGoalsCard;
