import React, { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LabelList,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  Users,
  ShieldCheck,
  UserCheck,
  AlertTriangle,
  UserPlus,
  Activity,
  Gauge,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/ui/card";
import { Badge } from "../../components/ui/badge";
import { StatTile } from "../../components/StatTile";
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

const ROLE_AVATAR_TONE: Record<AdminUser["role"], string> = {
  admin: "bg-gradient-to-br from-primary to-accent text-on-primary",
  user: "bg-surface-alt text-muted",
};

const initialsOf = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "?";

const NEW_SIGNUP_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;

// Both fetches below pull at most 100 rows (the admin list endpoints' own
// clamp — see adminController.ts's MAX_LIMIT), which is everything at this
// app's realistic scale.
const bucketLogsByAction = (logs: AuditLogEntry[]) => {
  const counts = new Map<string, number>();
  logs.forEach((l) => counts.set(l.action, (counts.get(l.action) ?? 0) + 1));
  return Array.from(counts.entries())
    .map(([action, count]) => ({ action: humanizeAction(action), count }))
    .sort((a, b) => b.count - a.count);
};

const RECENT_SIGNUPS_COUNT = 5;

const chartTooltipStyle = {
  background: "var(--color-surface)",
  border: "1px solid var(--color-border)",
  fontSize: 12,
};
const axisTick = { fontSize: 11, fill: "var(--color-text-muted)" };

// activityData is sorted count-descending, so index 0 is always the
// standout bar — it gets a floating value pill (like a permanently-open
// tooltip) instead of the plain muted number the other bars get.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ActivityBarLabel = (props: any) => {
  const x = Number(props.x ?? 0);
  const y = Number(props.y ?? 0);
  const width = Number(props.width ?? 0);
  const { value, index } = props;
  const cx = x + width / 2;
  if (index === 0) {
    const pillWidth = 40;
    return (
      <g>
        <rect
          x={cx - pillWidth / 2}
          y={y - 28}
          width={pillWidth}
          height={20}
          rx={10}
          fill="var(--color-text)"
        />
        <text
          x={cx}
          y={y - 14}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={11}
          fontWeight={600}
          fill="var(--color-surface)"
        >
          {value}
        </text>
      </g>
    );
  }
  return (
    <text
      x={cx}
      y={y - 8}
      textAnchor="middle"
      fontSize={11}
      fill="var(--color-text-muted)"
    >
      {value}
    </text>
  );
};

const ACTIVITY_GAUGE_COLORS = { active: "var(--color-primary)", rest: "var(--color-border-strong)" };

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
  const newSignupsCount = users.filter(
    (u) => Date.now() - new Date(u.createdAt).getTime() < NEW_SIGNUP_WINDOW_MS
  ).length;
  const inactiveUsers = users.length - activeUsers;
  const activePercent = users.length > 0 ? Math.round((activeUsers / users.length) * 100) : 0;
  const activityGaugeData = [
    { key: "active", value: activePercent },
    { key: "rest", value: 100 - activePercent },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile
          label="Total users"
          value={totalUsers}
          icon={Users}
          tone="primary"
          trend={newSignupsCount > 0 ? `+${newSignupsCount} this week` : undefined}
        />
        <StatTile
          label={isTruncated ? "Active users (recent)" : "Active users"}
          value={activeUsers}
          icon={UserCheck}
          tone="info"
        />
        <StatTile
          label={isTruncated ? "Admins (recent)" : "Admins"}
          value={adminCount}
          icon={ShieldCheck}
          tone="warning"
        />
        <StatTile
          label="Maintenance mode"
          value={maintenanceMode ? "ON" : "OFF"}
          icon={AlertTriangle}
          tone={maintenanceMode ? "danger" : "success"}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="rounded-2xl shadow-md lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary-light text-primary">
                <UserPlus className="h-4 w-4" />
              </span>
              Recent signups
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            {recentSignups.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted">No users yet.</p>
            ) : (
              <div className="divide-y divide-border">
                {recentSignups.map((u) => (
                  <div key={u.id} className="flex items-center gap-3 py-2.5">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${ROLE_AVATAR_TONE[u.role]}`}
                    >
                      {initialsOf(u.name)}
                    </div>
                    <div className="min-w-0 flex-1">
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

        <Card className="rounded-2xl shadow-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary-light text-primary">
                <Activity className="h-4 w-4" />
              </span>
              Recent activity by action
            </CardTitle>
          </CardHeader>
          <CardContent className="h-72 pt-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={activityData} margin={{ top: 20 }}>
                <defs>
                  <linearGradient id="activityBarGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--color-primary)" />
                    <stop offset="100%" stopColor="var(--color-accent)" />
                  </linearGradient>
                </defs>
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
                <Bar dataKey="count" fill="url(#activityBarGradient)" radius={[6, 6, 0, 0]}>
                  <LabelList dataKey="count" content={ActivityBarLabel} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="rounded-2xl shadow-md lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary-light text-primary">
                <Gauge className="h-4 w-4" />
              </span>
              {isTruncated ? "Active users (recent)" : "Active users"}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="relative h-40">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={activityGaugeData}
                    dataKey="value"
                    nameKey="key"
                    startAngle={90}
                    endAngle={-270}
                    innerRadius="70%"
                    outerRadius="100%"
                    cornerRadius={8}
                    stroke="none"
                    isAnimationActive={false}
                  >
                    <Cell key="active" fill={ACTIVITY_GAUGE_COLORS.active} />
                    <Cell key="rest" fill={ACTIVITY_GAUGE_COLORS.rest} />
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <p className="text-2xl font-bold text-foreground">{activePercent}%</p>
                <p className="text-xs text-muted">active</p>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-4 text-center">
              <div>
                <p className="text-xs text-muted">Total users</p>
                <p className="text-lg font-semibold text-foreground">{totalUsers}</p>
              </div>
              <div>
                <p className="text-xs text-muted">{isTruncated ? "Inactive (recent)" : "Inactive"}</p>
                <p className="text-lg font-semibold text-foreground">{inactiveUsers}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AdminOverviewTab;
