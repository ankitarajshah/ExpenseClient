import React, { useEffect, useState } from "react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import { Users, ShieldCheck, UserCheck, AlertTriangle } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/ui/card";
import { Badge } from "../../components/ui/badge";
import LoadingState from "../../components/LoadingState";
import { fetchAdminUsers, fetchAuditLogs, fetchSettings } from "../../services/api";
import { humanizeAction } from "./actionLabels";

type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  isActive: boolean;
  createdAt: string;
};
type AuditLogEntry = { id: string; action: string; createdAt: string };

const StatTile: React.FC<{ label: string; value: string | number; icon: React.ElementType }> = ({
  label,
  value,
  icon: Icon,
}) => (
  <Card>
    <CardContent className="flex items-center gap-3 p-5">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-light text-primary">
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="text-xs text-muted">{label}</p>
        <p className="text-xl font-semibold text-foreground">{value}</p>
      </div>
    </CardContent>
  </Card>
);

// Both fetches below pull at most 100 rows (the admin list endpoints' own
// clamp — see adminController.ts's MAX_LIMIT), which is everything at this
// app's realistic scale.
const bucketLogsByAction = (logs: AuditLogEntry[]) => {
  const counts = new Map<string, number>();
  logs.forEach((l) => counts.set(l.action, (counts.get(l.action) ?? 0) + 1));
  return Array.from(counts.entries()).map(([action, count]) => ({
    action: humanizeAction(action),
    count,
  }));
};

const RECENT_SIGNUPS_COUNT = 5;

const chartTooltipStyle = {
  background: "var(--color-surface)",
  border: "1px solid var(--color-border)",
  fontSize: 12,
};
const axisTick = { fontSize: 11, fill: "var(--color-text-muted)" };

const AdminOverviewTab: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [totalUsers, setTotalUsers] = useState(0);
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [maintenanceMode, setMaintenanceMode] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const [usersRes, logsRes, settings] = await Promise.all([
          fetchAdminUsers({ page: 1, limit: 100 }),
          fetchAuditLogs({ page: 1, limit: 100 }),
          fetchSettings(),
        ]);
        setUsers(usersRes.users);
        setTotalUsers(usersRes.totalItems);
        setLogs(logsRes.logs);
        const maintenance = settings.find((s: { key: string }) => s.key === "maintenanceMode");
        setMaintenanceMode(!!maintenance?.value);
      } catch (err) {
        console.error("Error loading admin overview:", err);
        setError("Failed to load admin overview.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return <LoadingState label="Loading overview..." />;
  }
  if (error) {
    return (
      <div className="flex items-center gap-2 rounded-md border border-danger/20 bg-danger-bg px-4 py-3 text-sm text-danger">
        {error}
      </div>
    );
  }

  const activeUsers = users.filter((u) => u.isActive).length;
  const adminCount = users.filter((u) => u.role === "admin").length;
  const activityData = bucketLogsByAction(logs);
  // Only hedge the stat tiles when the 100-row fetch genuinely didn't cover
  // every user — at this app's actual scale that's never true, and an
  // unconditional "(recent)" reads as a confusing qualifier on a number
  // that's already exact.
  const isTruncated = totalUsers > users.length;
  const recentSignups = users.slice(0, RECENT_SIGNUPS_COUNT);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Total users" value={totalUsers} icon={Users} />
        <StatTile
          label={isTruncated ? "Active users (recent)" : "Active users"}
          value={activeUsers}
          icon={UserCheck}
        />
        <StatTile
          label={isTruncated ? "Admins (recent)" : "Admins"}
          value={adminCount}
          icon={ShieldCheck}
        />
        <StatTile
          label="Maintenance mode"
          value={maintenanceMode ? "ON" : "OFF"}
          icon={AlertTriangle}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent signups</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            {recentSignups.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted">No users yet.</p>
            ) : (
              <div className="divide-y divide-border">
                {recentSignups.map((u) => (
                  <div key={u.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">{u.name}</p>
                      <p className="truncate text-xs text-muted">{u.email}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Badge variant={u.role === "admin" ? "info" : "outline"}>{u.role}</Badge>
                      <span className="whitespace-nowrap text-xs text-muted">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent activity by action</CardTitle>
          </CardHeader>
          <CardContent className="h-64 pt-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={activityData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis
                  dataKey="action"
                  tick={{ ...axisTick, fontSize: 10 }}
                  interval={0}
                  angle={-20}
                  textAnchor="end"
                  height={60}
                />
                <YAxis allowDecimals={false} tick={axisTick} />
                <Tooltip contentStyle={chartTooltipStyle} />
                <Bar dataKey="count" fill="var(--color-success)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AdminOverviewTab;
