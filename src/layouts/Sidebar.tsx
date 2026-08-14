import React, { useEffect, useRef } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  Wallet,
  LayoutDashboard,
  Receipt,
  PlusCircle,
  FileStack,
  PiggyBank,
  Target,
  Landmark,
  Settings,
  Shield,
  X,
  LogOut,
} from "lucide-react";
import { cn } from "lib/utils";
import { useAuth } from "../contexts/AuthContext";

interface SidebarProps {
  mobileOpen: boolean;
  onClose: () => void;
  triggerRef?: React.RefObject<HTMLButtonElement>;
}

const navItems = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/all", label: "All Transactions", icon: Receipt },
  { to: "/transaction-form", label: "Add Transaction", icon: PlusCircle },
  { to: "/bulkInsert", label: "Bulk Insert", icon: FileStack },
  { to: "/accounts", label: "Accounts", icon: Landmark },
  { to: "/budgets", label: "Budgets", icon: PiggyBank },
  { to: "/goals", label: "Goals", icon: Target },
  { to: "/settings", label: "Settings", icon: Settings },
];

const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, onClose, triggerRef }) => {
  const asideRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // Admin link only shown to admins — a non-admin has no entry point into a
  // page AdminRoute would immediately bounce them out of anyway.
  const items =
    user?.role === "admin"
      ? [...navItems, { to: "/admin", label: "Admin", icon: Shield }]
      : navItems;

  const handleClose = () => {
    onClose();
    triggerRef?.current?.focus();
  };

  const handleLogout = async () => {
    handleClose();
    await logout();
    navigate("/login", { replace: true });
  };

  useEffect(() => {
    if (!mobileOpen) return;

    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        handleClose();
        return;
      }

      if (event.key !== "Tab" || !asideRef.current) return;

      const focusable = asideRef.current.querySelectorAll<HTMLElement>(
        "a[href], button:not([disabled])"
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mobileOpen]);

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 md:hidden"
          onClick={handleClose}
          aria-hidden="true"
        />
      )}
      <aside
        ref={asideRef}
        role="dialog"
        aria-modal={mobileOpen}
        aria-label="Main navigation"
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-border bg-surface transition-transform duration-base md:sticky md:top-0 md:z-auto md:h-screen md:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex items-center justify-between px-5 py-5">
          <NavLink
            to="/"
            className="flex items-center gap-2 text-lg font-bold text-primary"
            onClick={handleClose}
          >
            <Wallet className="h-5 w-5" />
            DailyExp
          </NavLink>
          <button
            ref={closeButtonRef}
            className="text-muted md:hidden"
            onClick={handleClose}
            aria-label="Close menu"
            type="button"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="flex flex-1 flex-col gap-1 px-3">
          {items.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              onClick={handleClose}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors duration-base",
                  isActive
                    ? "bg-primary text-on-primary"
                    : "text-foreground hover:bg-surface-alt"
                )
              }
            >
              <Icon className="h-4 w-4" />
              {label}
            </NavLink>
          ))}
        </nav>
        {user && (
          <div className="border-t border-border px-3 py-4">
            <div className="mb-2 px-3">
              <p className="truncate text-sm font-medium text-foreground">{user.name}</p>
              <p className="truncate text-xs text-muted">{user.email}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-foreground transition-colors duration-base hover:bg-surface-alt"
            >
              <LogOut className="h-4 w-4" />
              Log out
            </button>
          </div>
        )}
      </aside>
    </>
  );
};

export default Sidebar;
