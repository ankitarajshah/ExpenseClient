import React from "react";
import { Receipt, type LucideIcon } from "lucide-react";

interface EmptyStateProps {
  title?: string;
  message?: string;
  icon?: LucideIcon;
}

/**
 * Friendlier replacement for a bare "No transactions found" line — an icon,
 * a heading and a supporting line, centered in the available space.
 */
const EmptyState: React.FC<EmptyStateProps> = ({
  title = "No transactions found",
  message = "Try adjusting your search or add a new transaction to get started.",
  icon: Icon = Receipt,
}) => {
  return (
    <div className="flex flex-col items-center py-12 text-center">
      <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-primary-light text-primary">
        <Icon className="h-6 w-6" aria-hidden="true" />
      </div>
      <h5 className="mb-1 text-base font-semibold text-foreground">{title}</h5>
      <p className="mb-0 max-w-xs text-sm text-muted">{message}</p>
    </div>
  );
};

export default EmptyState;
