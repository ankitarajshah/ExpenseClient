import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { motion } from "framer-motion";
import { PiggyBank, Pencil, Power, Trash2, Plus } from "lucide-react";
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
import { fetchBudgets, fetchCategories, updateBudget, deleteBudget } from "../services/api";
import BudgetForm, { Budget } from "./BudgetForm";

type BudgetWithProgress = Budget & {
  spent: number;
  remaining: number;
  percentUsed: number;
};

type Category = { id: string; name: string };

const PERIOD_LABEL: Record<Budget["period"], string> = {
  weekly: "Weekly",
  monthly: "Monthly",
  yearly: "Yearly",
};

const progressBarColor = (percentUsed: number) => {
  if (percentUsed >= 100) return "bg-danger";
  if (percentUsed >= 75) return "bg-warning";
  return "bg-success";
};

const extractErrorMessage = (error: unknown, fallback: string): string => {
  if (axios.isAxiosError(error) && error.response) {
    return error.response.data?.message || fallback;
  }
  return fallback;
};

const BudgetList: React.FC = () => {
  const [budgets, setBudgets] = useState<BudgetWithProgress[]>([]);
  const [categoryNames, setCategoryNames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [deletingBudget, setDeletingBudget] = useState<BudgetWithProgress | null>(null);
  // Tracks in-flight toggle/delete requests so a double-click can't fire two
  // requests for the same budget (e.g. a second DELETE landing on an
  // already-deleted row and surfacing a confusing "failed" toast for what
  // was actually a successful first delete).
  const [pendingBudgetId, setPendingBudgetId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const [budgetData, categoryData] = await Promise.all([
          fetchBudgets(),
          fetchCategories(),
        ]);
        setBudgets(budgetData);
        setCategoryNames(
          Object.fromEntries(categoryData.map((cat: Category) => [cat.id, cat.name]))
        );
      } catch (err) {
        console.error("Error loading budgets:", err);
        setError("Failed to load budgets.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  // `spent`/`remaining`/`percentUsed` are computed server-side only by the
  // list/get endpoints — create/update responses return the raw row. A
  // brand-new or just-edited budget can easily already have matching
  // transactions (or a changed amount), so a full refetch after any
  // mutation is the only way to show correct progress instead of a
  // momentarily-wrong "0 spent" or stale percentage until the next reload.
  const refetchBudgets = async () => {
    try {
      const budgetData = await fetchBudgets();
      setBudgets(budgetData);
    } catch (err) {
      console.error("Error refreshing budgets:", err);
      toast.error("Budget saved, but the list failed to refresh.");
    }
  };

  const openCreateForm = () => {
    setEditingBudget(null);
    setFormOpen(true);
  };

  const openEditForm = (budget: BudgetWithProgress) => {
    setEditingBudget(budget);
    setFormOpen(true);
  };

  const handleSaved = async (_saved: Budget) => {
    await refetchBudgets();
  };

  const handleToggleActive = async (budget: BudgetWithProgress) => {
    if (pendingBudgetId) return;
    setPendingBudgetId(budget.id);
    try {
      const updated = await updateBudget(budget.id, { isActive: !budget.isActive });
      await refetchBudgets();
      toast.success(updated.isActive ? "Budget activated." : "Budget deactivated.");
    } catch (err) {
      console.error("Error toggling budget status:", err);
      toast.error(extractErrorMessage(err, "Failed to update budget status."));
    } finally {
      setPendingBudgetId(null);
    }
  };

  const handleDelete = async () => {
    if (!deletingBudget || deleting) return;
    setDeleting(true);
    try {
      await deleteBudget(deletingBudget.id);
      setBudgets((prev) => prev.filter((b) => b.id !== deletingBudget.id));
      toast.success("Budget deleted successfully!");
    } catch (err) {
      console.error("Error deleting budget:", err);
      toast.error(extractErrorMessage(err, "Failed to delete budget."));
    } finally {
      setDeleting(false);
      setDeletingBudget(null);
    }
  };

  return (
    <div className="container mt-md-4 mt-3">
      <div className="mb-3 flex items-center justify-between">
        <h4 className="mb-0 text-lg font-semibold text-foreground">Budgets</h4>
        <Button onClick={openCreateForm}>
          <Plus className="h-4 w-4" />
          Add Budget
        </Button>
      </div>

      {loading ? (
        <LoadingState label="Loading budgets..." />
      ) : error ? (
        <div className="flex items-center gap-2 rounded-md border border-danger/20 bg-danger-bg px-4 py-3 text-sm text-danger">
          {error}
        </div>
      ) : budgets.length === 0 ? (
        <Card>
          <EmptyState
            title="No budgets found"
            message="Create a budget to start tracking your spending."
            icon={PiggyBank}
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
                    <th scope="col" className="px-4 py-3">Category</th>
                    <th scope="col" className="px-4 py-3">Period</th>
                    <th scope="col" className="px-4 py-3">Progress</th>
                    <th scope="col" className="px-4 py-3">Status</th>
                    <th scope="col" className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {budgets.map((budget) => (
                    <tr
                      key={budget.id}
                      className="transition-colors duration-base hover:bg-surface-alt/50"
                    >
                      <td className="px-4 py-3 font-medium text-foreground">{budget.name}</td>
                      <td className="px-4 py-3 text-muted">
                        {budget.categoryId ? categoryNames[budget.categoryId] ?? "—" : "Overall"}
                      </td>
                      <td className="px-4 py-3 text-muted">{PERIOD_LABEL[budget.period]}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-1">
                          <div className="h-2 w-40 overflow-hidden rounded-pill bg-surface-alt">
                            <div
                              className={`h-full ${progressBarColor(budget.percentUsed)}`}
                              style={{ width: `${Math.min(budget.percentUsed, 100)}%` }}
                            />
                          </div>
                          <span className="text-xs text-muted">
                            {budget.spent} / {budget.amount} ({Math.round(budget.percentUsed)}%)
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={budget.isActive ? "success" : "outline"}>
                          {budget.isActive ? "Active" : "Paused"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => openEditForm(budget)}
                            title="Edit"
                            aria-label="Edit budget"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => handleToggleActive(budget)}
                            disabled={pendingBudgetId === budget.id}
                            title={budget.isActive ? "Deactivate" : "Activate"}
                            aria-label={budget.isActive ? "Deactivate budget" : "Activate budget"}
                          >
                            <Power className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => setDeletingBudget(budget)}
                            title="Delete"
                            aria-label="Delete budget"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </motion.div>
      )}

      <BudgetForm
        open={formOpen}
        onOpenChange={setFormOpen}
        budget={editingBudget}
        onSaved={handleSaved}
      />

      <Dialog
        open={!!deletingBudget}
        onOpenChange={(open) => {
          // Ignored while a delete is in flight (Escape/backdrop/the dialog's
          // own X button all route through here) — same reasoning as
          // BudgetForm not letting itself be dismissed mid-save.
          if (!open && !deleting) setDeletingBudget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete budget</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted">
            Are you sure you want to delete "{deletingBudget?.name}"? This cannot be undone.
          </p>
          <DialogFooter>
            <Button
              variant="secondary"
              onClick={() => setDeletingBudget(null)}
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

export default BudgetList;
