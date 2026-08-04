import React, { useRef, useState } from "react";
import Sidebar from "./Sidebar";
import TopNav from "./TopNav";

interface AppShellProps {
  onSearch: () => void;
  children: React.ReactNode;
}

const AppShell: React.FC<AppShellProps> = ({ onSearch, children }) => {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  return (
    <div className="min-h-screen bg-background text-foreground md:grid md:grid-cols-[16rem_1fr]">
      <Sidebar
        mobileOpen={mobileNavOpen}
        onClose={() => setMobileNavOpen(false)}
        triggerRef={menuButtonRef}
      />
      <div className="flex min-h-screen flex-col">
        <TopNav
          onSearch={onSearch}
          onMenuClick={() => setMobileNavOpen(true)}
          menuButtonRef={menuButtonRef}
        />
        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
};

export default AppShell;
