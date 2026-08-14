import React, { useState } from "react";
import { Landmark } from "lucide-react";
import { cn } from "lib/utils";
import BankConnectionsTab from "./settings/BankConnectionsTab";

type TabKey = "connections";

const TABS: { key: TabKey; label: string; icon: React.ElementType }[] = [
  { key: "connections", label: "Bank Connections", icon: Landmark },
];

// Same in-page tab pattern as pages/admin/AdminPanel.tsx — a single tab for
// now, but structured so a future "Billing" or other settings tab slots in
// the same way without introducing nested routes this codebase doesn't use.
const SettingsPanel: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabKey>("connections");

  return (
    <div className="container mt-md-4 mt-3">
      <h4 className="mb-3 text-lg font-semibold text-foreground">Settings</h4>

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

      {activeTab === "connections" && <BankConnectionsTab />}
    </div>
  );
};

export default SettingsPanel;
