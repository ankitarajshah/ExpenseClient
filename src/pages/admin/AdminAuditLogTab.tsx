import React, { useEffect, useState } from "react";
import { Card } from "../../components/ui/card";
import { Badge } from "../../components/ui/badge";
import LoadingState from "../../components/LoadingState";
import EmptyState from "../../components/EmptyState";
import PaginationControls from "../../components/PaginationControls";
import { fetchAuditLogs } from "../../services/api";
import { humanizeAction } from "./actionLabels";

type AuditLogEntry = {
  id: string;
  action: string;
  targetType: string | null;
  targetId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  actor: { id: string; name: string; email: string } | null;
};

const LIMIT = 15;

const formatMetadata = (metadata: Record<string, unknown> | null): string => {
  if (!metadata) return "—";
  if ("from" in metadata && "to" in metadata) {
    return `${String(metadata.from)} → ${String(metadata.to)}`;
  }
  return JSON.stringify(metadata);
};

const AdminAuditLogTab: React.FC = () => {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const load = async (targetPage: number) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAuditLogs({ page: targetPage, limit: LIMIT });
      setLogs(data.logs);
      setTotalItems(data.totalItems);
      setPage(data.currentPage);
    } catch (err) {
      console.error("Error loading audit logs:", err);
      setError("Failed to load audit logs.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) {
    return <LoadingState label="Loading audit log..." rows={6} />;
  }
  if (error) {
    return (
      <div className="flex items-center gap-2 rounded-md border border-danger/20 bg-danger-bg px-4 py-3 text-sm text-danger">
        {error}
      </div>
    );
  }
  if (logs.length === 0) {
    return (
      <Card>
        <EmptyState title="No activity yet" message="Admin actions will appear here." />
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <Card className="overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead>
              <tr className="border-b border-border bg-surface-alt/60 text-left text-xs font-semibold uppercase tracking-wide text-muted">
                <th scope="col" className="px-4 py-3">Actor</th>
                <th scope="col" className="px-4 py-3">Action</th>
                <th scope="col" className="px-4 py-3">Target</th>
                <th scope="col" className="px-4 py-3">Details</th>
                <th scope="col" className="px-4 py-3">When</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {logs.map((log) => (
                <tr
                  key={log.id}
                  className="transition-colors duration-base hover:bg-surface-alt/50"
                >
                  <td className="px-4 py-3">
                    {log.actor ? (
                      <div>
                        <div className="font-medium text-foreground">{log.actor.name}</div>
                        <div className="text-xs text-muted">{log.actor.email}</div>
                      </div>
                    ) : (
                      <span className="text-muted">Deleted user</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="outline" title={log.action}>
                      {humanizeAction(log.action)}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-muted">
                    {log.targetType ? `${log.targetType}: ${log.targetId}` : "—"}
                  </td>
                  <td className="px-4 py-3 text-muted">{formatMetadata(log.metadata)}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-muted">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {totalItems > LIMIT && (
        <div className="flex justify-center">
          <PaginationControls
            totalItems={totalItems}
            currentPage={page}
            limit={LIMIT}
            onPageChange={load}
          />
        </div>
      )}
    </div>
  );
};

export default AdminAuditLogTab;
