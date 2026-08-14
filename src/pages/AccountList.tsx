import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { motion } from "framer-motion";
import { Wallet, Pencil, Trash2, Plus } from "lucide-react";
import { Card } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../components/ui/dialog";
import LoadingState from "../components/LoadingState";
import EmptyState from "../components/EmptyState";
import { fetchAccounts, deleteAccount, extractErrorMessage, logApiError } from "../services/api";
import { formatCurrency } from "../lib/format";
import AccountForm, { Account } from "./AccountForm";

type AccountWithBalance = Account & {
  balance: number;
  owed: number | null;
  availableCredit: number | null;
};

const TYPE_LABEL: Record<Account["accountType"], string> = {
  cash: "Cash",
  bank: "Bank",
  credit_card: "Credit Card",
};

const AccountList: React.FC = () => {
  const [accounts, setAccounts] = useState<AccountWithBalance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [deletingAccount, setDeletingAccount] = useState<AccountWithBalance | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        setAccounts(await fetchAccounts());
      } catch (err) {
        logApiError("Error loading accounts:", err);
        setError("Failed to load accounts.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  // Balances are computed server-side from every transaction against the
  // account — same reasoning as BudgetList's refetch-after-mutation: the
  // create/update response only reflects the one row just changed, not
  // necessarily any of the totals, so a full refetch keeps every balance
  // on screen accurate rather than momentarily stale.
  const refetchAccounts = async () => {
    try {
      setAccounts(await fetchAccounts());
    } catch (err) {
      logApiError("Error refreshing accounts:", err);
      toast.error("Account saved, but the list failed to refresh.");
    }
  };

  const openCreateForm = () => {
    setEditingAccount(null);
    setFormOpen(true);
  };

  const openEditForm = (account: AccountWithBalance) => {
    setEditingAccount(account);
    setFormOpen(true);
  };

  const handleSaved = async () => {
    await refetchAccounts();
  };

  const handleDelete = async () => {
    if (!deletingAccount || deleting) return;
    setDeleting(true);
    try {
      await deleteAccount(deletingAccount.id);
      setAccounts((prev) => prev.filter((a) => a.id !== deletingAccount.id));
      toast.success("Account deleted successfully!");
    } catch (err) {
      logApiError("Error deleting account:", err);
      toast.error(extractErrorMessage(err, "Failed to delete account."));
    } finally {
      setDeleting(false);
      setDeletingAccount(null);
    }
  };

  return (
    <div className="container mt-md-4 mt-3">
      <div className="mb-3 flex items-center justify-between">
        <h4 className="mb-0 text-lg font-semibold text-foreground">Accounts</h4>
        <Button onClick={openCreateForm}>
          <Plus className="h-4 w-4" />
          Add Account
        </Button>
      </div>

      {loading ? (
        <LoadingState label="Loading accounts..." />
      ) : error ? (
        <div className="flex items-center gap-2 rounded-md border border-danger/20 bg-danger-bg px-4 py-3 text-sm text-danger">
          {error}
        </div>
      ) : accounts.length === 0 ? (
        <Card>
          <EmptyState
            title="No accounts found"
            message="Add a cash, bank, or credit card account to start tracking balances."
            icon={Wallet}
          />
        </Card>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          <Card className="overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead>
                  <tr className="border-b border-border bg-surface-alt/60 text-left text-xs font-semibold uppercase tracking-wide text-muted">
                    <th scope="col" className="px-4 py-3">Name</th>
                    <th scope="col" className="px-4 py-3">Type</th>
                    <th scope="col" className="px-4 py-3">Account #</th>
                    <th scope="col" className="px-4 py-3">Balance</th>
                    <th scope="col" className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {accounts.map((acc) => {
                    const isCreditCard = acc.accountType === "credit_card";
                    const nearLimit =
                      isCreditCard &&
                      acc.creditLimit != null &&
                      acc.owed != null &&
                      acc.owed / acc.creditLimit >= 0.9;
                    return (
                      <tr
                        key={acc.id}
                        className="transition-colors duration-base hover:bg-surface-alt/50"
                      >
                        <td className="px-4 py-3 font-medium text-foreground">{acc.name}</td>
                        <td className="px-4 py-3">
                          <Badge variant={isCreditCard ? "warning" : "outline"}>
                            {TYPE_LABEL[acc.accountType]}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-muted">{acc.accNumber ?? "—"}</td>
                        <td className="px-4 py-3">
                          {isCreditCard ? (
                            <div className="flex flex-col gap-0.5">
                              <span
                                className={`font-medium ${nearLimit ? "text-danger" : "text-foreground"}`}
                              >
                                {formatCurrency(acc.owed ?? 0)} owed
                              </span>
                              {acc.availableCredit != null && (
                                <span className="text-xs text-muted">
                                  {formatCurrency(acc.availableCredit)} available
                                </span>
                              )}
                            </div>
                          ) : (
                            <span
                              className={`font-medium ${acc.balance < 0 ? "text-danger" : "text-success"}`}
                            >
                              {formatCurrency(acc.balance)}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => openEditForm(acc)}
                              title="Edit"
                              aria-label="Edit account"
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => setDeletingAccount(acc)}
                              title="Delete"
                              aria-label="Delete account"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </motion.div>
      )}

      <AccountForm
        open={formOpen}
        onOpenChange={setFormOpen}
        account={editingAccount}
        onSaved={handleSaved}
      />

      <Dialog
        open={!!deletingAccount}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeletingAccount(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete account</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted">
            Are you sure you want to delete "{deletingAccount?.name}"? This cannot be undone.
          </p>
          <DialogFooter>
            <Button
              variant="secondary"
              onClick={() => setDeletingAccount(null)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AccountList;
