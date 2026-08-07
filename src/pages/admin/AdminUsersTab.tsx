import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { MoreVertical } from "lucide-react";
import { Card } from "../../components/ui/card";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "../../components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../../components/ui/dialog";
import LoadingState from "../../components/LoadingState";
import EmptyState from "../../components/EmptyState";
import PaginationControls from "../../components/PaginationControls";
import { useAuth } from "../../contexts/AuthContext";
import {
  fetchAdminUsers,
  changeUserRole,
  setUserActive,
  revokeUserSessions,
} from "../../services/api";

type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  isActive: boolean;
  isEmailVerified: boolean;
  createdAt: string;
};

type ConfirmAction = { type: "deactivate" | "revoke"; user: AdminUser };

const extractErrorMessage = (error: unknown, fallback: string): string => {
  if (axios.isAxiosError(error) && error.response) {
    return error.response.data?.message || fallback;
  }
  return fallback;
};

const LIMIT = 10;

const AdminUsersTab: React.FC = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const [pendingUserId, setPendingUserId] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);
  const [confirming, setConfirming] = useState(false);

  const load = async (targetPage: number) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminUsers({ page: targetPage, limit: LIMIT });
      setUsers(data.users);
      setTotalItems(data.totalItems);
      setPage(data.currentPage);
    } catch (err) {
      console.error("Error loading users:", err);
      setError("Failed to load users.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRoleToggle = async (target: AdminUser) => {
    if (pendingUserId) return;
    setPendingUserId(target.id);
    try {
      const nextRole = target.role === "admin" ? "user" : "admin";
      await changeUserRole(target.id, nextRole);
      toast.success(
        nextRole === "admin" ? `${target.name} is now an admin.` : `${target.name} is now a user.`
      );
      await load(page);
    } catch (err) {
      console.error("Error changing role:", err);
      toast.error(extractErrorMessage(err, "Failed to change role."));
    } finally {
      setPendingUserId(null);
    }
  };

  const handleActivate = async (target: AdminUser) => {
    if (pendingUserId) return;
    setPendingUserId(target.id);
    try {
      await setUserActive(target.id, true);
      toast.success(`${target.name} reactivated.`);
      await load(page);
    } catch (err) {
      console.error("Error activating user:", err);
      toast.error(extractErrorMessage(err, "Failed to activate user."));
    } finally {
      setPendingUserId(null);
    }
  };

  const handleConfirm = async () => {
    if (!confirmAction || confirming) return;
    setConfirming(true);
    const { type, user: target } = confirmAction;
    try {
      if (type === "deactivate") {
        await setUserActive(target.id, false);
        toast.success(`${target.name} deactivated.`);
      } else {
        await revokeUserSessions(target.id);
        toast.success(`Sessions revoked for ${target.name}.`);
      }
      await load(page);
    } catch (err) {
      console.error("Error performing user action:", err);
      toast.error(
        extractErrorMessage(
          err,
          type === "deactivate" ? "Failed to deactivate user." : "Failed to revoke sessions."
        )
      );
    } finally {
      setConfirming(false);
      setConfirmAction(null);
    }
  };

  if (loading) {
    return <LoadingState label="Loading users..." />;
  }
  if (error) {
    return (
      <div className="flex items-center gap-2 rounded-md border border-danger/20 bg-danger-bg px-4 py-3 text-sm text-danger">
        {error}
      </div>
    );
  }
  if (users.length === 0) {
    return (
      <Card>
        <EmptyState title="No users found" message="No registered users yet." />
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <Card className="overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-border bg-surface-alt/60 text-left text-xs font-semibold uppercase tracking-wide text-muted">
                <th scope="col" className="px-4 py-3">Name</th>
                <th scope="col" className="px-4 py-3">Email</th>
                <th scope="col" className="px-4 py-3">Role</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-4 py-3">Verified</th>
                <th scope="col" className="px-4 py-3">Joined</th>
                <th scope="col" className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {users.map((target) => {
                const isSelf = target.id === currentUser?.id;
                return (
                  <tr
                    key={target.id}
                    className="transition-colors duration-base hover:bg-surface-alt/50"
                  >
                    <td className="px-4 py-3 font-medium text-foreground">
                      {target.name}
                      {isSelf && <span className="ml-1 text-xs text-muted">(you)</span>}
                    </td>
                    <td className="px-4 py-3 text-muted">{target.email}</td>
                    <td className="px-4 py-3">
                      <Badge variant={target.role === "admin" ? "info" : "outline"}>
                        {target.role}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={target.isActive ? "success" : "danger"}>
                        {target.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={target.isEmailVerified ? "success" : "outline"}>
                        {target.isEmailVerified ? "Verified" : "Unverified"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-muted">
                      {new Date(target.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            disabled={isSelf || pendingUserId === target.id}
                            aria-label="User actions"
                          >
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleRoleToggle(target)}>
                            {target.role === "admin" ? "Demote to user" : "Promote to admin"}
                          </DropdownMenuItem>
                          {target.isActive ? (
                            <DropdownMenuItem
                              onClick={() => setConfirmAction({ type: "deactivate", user: target })}
                            >
                              Deactivate
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem onClick={() => handleActivate(target)}>
                              Reactivate
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem
                            onClick={() => setConfirmAction({ type: "revoke", user: target })}
                          >
                            Revoke sessions
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                );
              })}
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

      <Dialog
        open={!!confirmAction}
        onOpenChange={(open) => {
          if (!open && !confirming) setConfirmAction(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {confirmAction?.type === "deactivate" ? "Deactivate user" : "Revoke sessions"}
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted">
            {confirmAction?.type === "deactivate"
              ? `Are you sure you want to deactivate "${confirmAction.user.name}"? This also signs them out of every existing session.`
              : `Are you sure you want to revoke every active session for "${confirmAction?.user.name}"? They will need to log in again.`}
          </p>
          <DialogFooter>
            <Button
              variant="secondary"
              onClick={() => setConfirmAction(null)}
              disabled={confirming}
            >
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleConfirm} disabled={confirming}>
              {confirming ? "Working..." : "Confirm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminUsersTab;
