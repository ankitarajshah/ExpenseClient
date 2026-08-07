import React, { useState } from "react";
import { LayoutDashboard, Users, Settings, ScrollText } from "lucide-react";
import { cn } from "lib/utils";
import AdminOverviewTab from "./AdminOverviewTab";
import AdminUsersTab from "./AdminUsersTab";
import AdminSettingsTab from "./AdminSettingsTab";
import AdminAuditLogTab from "./AdminAuditLogTab";

type TabKey = "overview" | "users" | "settings" | "auditLog";

const TABS: { key: TabKey; label: string; icon: React.ElementType }[] = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "users", label: "Users", icon: Users },
  { key: "settings", label: "Settings", icon: Settings },
  { key: "auditLog", label: "Audit Log", icon: ScrollText },
];

// A single page with an in-page tab bar rather than four sub-routes —
// matches the manual tab-bar style App.tsx already uses for the
// transaction tabs, and avoids introducing nested-route/<Outlet> machinery
// this codebase doesn't use anywhere else.
const AdminPanel: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabKey>("overview");

  return (
    <div className="container mt-md-4 mt-3">
      <h4 className="mb-3 text-lg font-semibold text-foreground">Admin Panel</h4>

      <div className="mb-4 flex gap-1 overflow-x-auto border-b border-border">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            className={cn(
              "flex shrink-0 items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors duration-base",
              activeTab === key
                ? "border-primary text-primary"
                : "border-transparent text-muted hover:text-foreground"
            )}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {activeTab === "overview" && <AdminOverviewTab />}
      {activeTab === "users" && <AdminUsersTab />}
      {activeTab === "settings" && <AdminSettingsTab />}
      {activeTab === "auditLog" && <AdminAuditLogTab />}
    </div>
  );
};

export default AdminPanel;
