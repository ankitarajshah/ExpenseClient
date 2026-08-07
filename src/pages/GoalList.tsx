import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { motion } from "framer-motion";
import { Target, Pencil, Power, Trash2, Plus, Eye } from "lucide-react";
import { Card } from "../components/ui/card";
import { Badge, type BadgeProps } from "../components/ui/badge";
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
import { fetchGoals, updateGoal, deleteGoal } from "../services/api";
import GoalForm, { Goal } from "./GoalForm";
import GoalDetailDialog from "./GoalDetailDialog";

type GoalWithProgress = Goal & {
  contributed: number;
  remaining: number;
  percentComplete: number;
  isAchieved: boolean;
};

const extractErrorMessage = (error: unknown, fallback: string): string => {
  if (axios.isAxiosError(error) && error.response) {
    return error.response.data?.message || fallback;
  }
  return fallback;
};

const goalStatus = (
  goal: GoalWithProgress
): { label: string; variant: BadgeProps["variant"] } => {
  if (goal.isAchieved) return { label: "Achieved", variant: "success" };
  if (goal.isActive) return { label: "Active", variant: "default" };
  return { label: "Paused", variant: "outline" };
};

const GoalList: React.FC = () => {
  const [goals, setGoals] = useState<GoalWithProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [deletingGoal, setDeletingGoal] = useState<GoalWithProgress | null>(null);
  const [detailGoalId, setDetailGoalId] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);

  // In-flight guards so a double-click can't fire two requests for the same
  // row — same fix applied to BudgetList after its adversarial review.
  const [pendingGoalId, setPendingGoalId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchGoals();
      setGoals(data);
    } catch (err) {
      console.error("Error loading goals:", err);
      setError("Failed to load goals.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  // create/update responses return the raw row, not the computed progress
  // fields — refetch the full list after any mutation instead of guessing,
  // same fix applied to Budget's create/update flow.
  const refetchGoals = async () => {
    try {
      const data = await fetchGoals();
      setGoals(data);
    } catch (err) {
      console.error("Error refreshing goals:", err);
      toast.error("Goal saved, but the list failed to refresh.");
    }
  };

  const openCreateForm = () => {
    setEditingGoal(null);
    setFormOpen(true);
  };

  const openEditForm = (goal: GoalWithProgress) => {
    setEditingGoal(goal);
    setFormOpen(true);
  };

  const openDetail = (goal: GoalWithProgress) => {
    setDetailGoalId(goal.id);
    setDetailOpen(true);
  };

  const handleSaved = async (_saved: Goal) => {
    await refetchGoals();
  };

  const handleToggleActive = async (goal: GoalWithProgress) => {
    if (pendingGoalId) return;
    setPendingGoalId(goal.id);
    try {
      const updated = await updateGoal(goal.id, { isActive: !goal.isActive });
      await refetchGoals();
      toast.success(updated.isActive ? "Goal activated." : "Goal deactivated.");
    } catch (err) {
      console.error("Error toggling goal status:", err);
      toast.error(extractErrorMessage(err, "Failed to update goal status."));
    } finally {
      setPendingGoalId(null);
    }
  };

  const handleDelete = async () => {
    if (!deletingGoal || deleting) return;
    setDeleting(true);
    try {
      await deleteGoal(deletingGoal.id);
      setGoals((prev) => prev.filter((g) => g.id !== deletingGoal.id));
      toast.success("Goal deleted successfully!");
    } catch (err) {
      console.error("Error deleting goal:", err);
      toast.error(extractErrorMessage(err, "Failed to delete goal."));
    } finally {
      setDeleting(false);
      setDeletingGoal(null);
    }
  };

  return (
    <div className="container mt-md-4 mt-3">
      <div className="mb-3 flex items-center justify-between">
        <h4 className="mb-0 text-lg font-semibold text-foreground">Goals</h4>
        <Button onClick={openCreateForm}>
          <Plus className="h-4 w-4" />
          Add Goal
        </Button>
      </div>

      {loading ? (
        <LoadingState label="Loading goals..." />
      ) : error ? (
        <div className="flex items-center gap-2 rounded-md border border-danger/20 bg-danger-bg px-4 py-3 text-sm text-danger">
          {error}
        </div>
      ) : goals.length === 0 ? (
        <Card>
          <EmptyState
            title="No goals found"
            message="Create a goal to start tracking your savings."
            icon={Target}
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
                    <th scope="col" className="px-4 py-3">Target Amount</th>
                    <th scope="col" className="px-4 py-3">Target Date</th>
                    <th scope="col" className="px-4 py-3">Progress</th>
                    <th scope="col" className="px-4 py-3">Status</th>
                    <th scope="col" className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {goals.map((goal) => {
                    const status = goalStatus(goal);
                    return (
                      <tr
                        key={goal.id}
                        className="transition-colors duration-base hover:bg-surface-alt/50"
                      >
                        <td className="px-4 py-3 font-medium text-foreground">{goal.name}</td>
                        <td className="px-4 py-3 text-muted">{goal.targetAmount}</td>
                        <td className="px-4 py-3 text-muted">
                          {goal.targetDate
                            ? new Date(goal.targetDate).toLocaleDateString()
                            : "—"}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-col gap-1">
                            <div className="h-2 w-40 overflow-hidden rounded-pill bg-surface-alt">
                              <div
                                className="h-full bg-success"
                                style={{ width: `${Math.min(goal.percentComplete, 100)}%` }}
                              />
                            </div>
                            <span className="text-xs text-muted">
                              {goal.contributed} / {goal.targetAmount} (
                              {Math.round(goal.percentComplete)}%)
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={status.variant}>{status.label}</Badge>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => openDetail(goal)}
                              title="View contributions"
                              aria-label="View goal contributions"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => openEditForm(goal)}
                              title="Edit"
                              aria-label="Edit goal"
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => handleToggleActive(goal)}
                              disabled={pendingGoalId === goal.id}
                              title={goal.isActive ? "Deactivate" : "Activate"}
                              aria-label={goal.isActive ? "Deactivate goal" : "Activate goal"}
                            >
                              <Power className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => setDeletingGoal(goal)}
                              title="Delete"
                              aria-label="Delete goal"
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

      <GoalForm open={formOpen} onOpenChange={setFormOpen} goal={editingGoal} onSaved={handleSaved} />

      <GoalDetailDialog
        open={detailOpen}
        onOpenChange={setDetailOpen}
        goalId={detailGoalId}
        onChanged={refetchGoals}
      />

      <Dialog
        open={!!deletingGoal}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeletingGoal(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete goal</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted">
            Are you sure you want to delete "{deletingGoal?.name}"? This will also delete all of
            its logged contributions and cannot be undone.
          </p>
          <DialogFooter>
            <Button
              variant="secondary"
              onClick={() => setDeletingGoal(null)}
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

export default GoalList;
