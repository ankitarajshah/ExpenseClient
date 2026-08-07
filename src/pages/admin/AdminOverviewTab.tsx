import React, { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { Users, ShieldCheck, UserCheck, AlertTriangle } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/ui/card";
import LoadingState from "../../components/LoadingState";
import { fetchAdminUsers, fetchAuditLogs, fetchSettings } from "../../services/api";

type AdminUser = { id: string; role: "user" | "admin"; isActive: boolean; createdAt: string };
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

// Both charts below fetch at most 100 rows (the admin list endpoints' own
// clamp — see adminController.ts's MAX_LIMIT). At the realistic scale of
// this app that's everything; if it's ever not, `bucketUsersByDay` still
// seeds its cumulative count from `totalItems` so the chart's final point
// stays honest even though its earlier history would be truncated.
const bucketUsersByDay = (users: AdminUser[], totalItems: number) => {
  const counts = new Map<string, number>();
  users.forEach((u) => {
    const day = u.createdAt.slice(0, 10);
    counts.set(day, (counts.get(day) ?? 0) + 1);
  });
  const sortedDays = Array.from(counts.keys()).sort();
  const baseline = Math.max(totalItems - users.length, 0);
  let cumulative = baseline;
  const points = sortedDays.map((day) => {
    cumulative += counts.get(day)!;
    return { date: day, users: cumulative };
  });

  // An AreaChart with a single point has nothing to draw a line/area
  // between — it renders as a bare floating dot, which reads as broken
  // rather than as "everyone signed up on the same day" (a genuinely
  // common case for this app's real data). Prepending a synthetic
  // day-before point at the pre-existing baseline count always gives the
  // chart a rising line to draw, and stays honest since it's exactly the
  // count that existed before the first plotted day.
  if (points.length > 0) {
    // Pure UTC arithmetic on the y/m/d components — `new Date("YYYY-MM-DD")`
    // parses as UTC midnight, but `.setDate()`/`.getDate()` operate in the
    // browser's local timezone, so mixing them here would silently land on
    // the wrong day for anyone west of UTC.
    const [year, month, day] = points[0].date.split("-").map(Number);
    const priorDate = new Date(Date.UTC(year, month - 1, day - 1));
    points.unshift({ date: priorDate.toISOString().slice(0, 10), users: baseline });
  }

  return points;
};

const bucketLogsByAction = (logs: AuditLogEntry[]) => {
  const counts = new Map<string, number>();
  logs.forEach((l) => counts.set(l.action, (counts.get(l.action) ?? 0) + 1));
  return Array.from(counts.entries()).map(([action, count]) => ({ action, count }));
};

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
  const growthData = bucketUsersByDay(users, totalUsers);
  const activityData = bucketLogsByAction(logs);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Total users" value={totalUsers} icon={Users} />
        <StatTile label="Active users (recent)" value={activeUsers} icon={UserCheck} />
        <StatTile label="Admins (recent)" value={adminCount} icon={ShieldCheck} />
        <StatTile
          label="Maintenance mode"
          value={maintenanceMode ? "ON" : "OFF"}
          icon={AlertTriangle}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">User growth</CardTitle>
          </CardHeader>
          <CardContent className="h-64 pt-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={growthData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="date" tick={axisTick} />
                <YAxis allowDecimals={false} tick={axisTick} />
                <Tooltip contentStyle={chartTooltipStyle} />
                <Area
                  type="monotone"
                  dataKey="users"
                  stroke="var(--color-primary)"
                  fill="var(--color-primary-light)"
                />
              </AreaChart>
            </ResponsiveContainer>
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
