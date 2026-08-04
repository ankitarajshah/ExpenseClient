import React from "react";
import { Skeleton } from "components/ui/skeleton";

interface LoadingStateProps {
  label?: string;
  rows?: number;
}

/**
 * Skeleton rows shown anywhere we're waiting on data, so the app never
 * flashes a jarring blank screen while a request is in flight.
 */
const LoadingState: React.FC<LoadingStateProps> = ({
  label = "Loading transactions...",
  rows = 5,
}) => {
  return (
    <div className="flex flex-col gap-3 py-4" role="status" aria-live="polite">
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="flex items-center gap-4">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 flex-1" />
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-8 w-16" />
        </div>
      ))}
    </div>
  );
};

export default LoadingState;
