import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { Trash2 } from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../components/ui/dialog";
import LoadingState from "../components/LoadingState";
import { fetchGoal, addContribution, deleteContribution } from "../services/api";

type Contribution = {
  id: string;
  amount: number;
  date: string;
  note: string | null;
};

type GoalDetail = {
  id: string;
  name: string;
  targetAmount: number;
  contributed: number;
  remaining: number;
  percentComplete: number;
  isAchieved: boolean;
  contributions: Contribution[];
};

interface GoalDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  goalId: string | null;
  // Contribution mutations change this goal's progress/status, which the
  // parent's list row also displays — without telling it to refetch, the
  // outer table shows stale spent/percent/badge until some unrelated action
  // happens to refresh it (e.g. editing the goal). Called after every
  // successful add/delete so the list row updates the moment this dialog's
  // own progress does.
  onChanged: () => void;
}

const extractErrorMessage = (error: unknown, fallback: string): string => {
  if (axios.isAxiosError(error) && error.response) {
    return error.response.data?.message || fallback;
  }
  return fallback;
};

// Own fetch/loading/error state (fetchGoal(id), not the parent list's data)
// since a goal's contribution history is only ever needed once this dialog
// is open — matches BudgetForm/BudgetList's pattern of each dialog owning
// exactly the data it needs.
const GoalDetailDialog: React.FC<GoalDetailDialogProps> = ({
  open,
  onOpenChange,
  goalId,
  onChanged,
}) => {
  const [goal, setGoal] = useState<GoalDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [amount, setAmount] = useState("");
  const [date, setDate] = useState("");
  const [note, setNote] = useState("");
  const [adding, setAdding] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const busy = adding || !!deletingId;

  const load = async () => {
    if (!goalId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchGoal(goalId);
      setGoal(data);
    } catch (err) {
      console.error("Error loading goal:", err);
      setError("Failed to load goal.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!open || !goalId) return;
    setAmount("");
    setDate("");
    setNote("");
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, goalId]);

  const handleAddContribution = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!goalId) return;

    const amountNum = Number(amount);
    if (!amount || Number.isNaN(amountNum) || amountNum <= 0) {
      toast.error("Contribution amount must be a positive number.");
      return;
    }

    setAdding(true);
    try {
      // The POST response is the raw contribution row, not the goal's
      // recomputed progress — refetch the goal detail so contributed/
      // remaining/percentComplete/isAchieved are never stale (same fix
      // applied to Budget's create/update flow).
      await addContribution(goalId, {
        amount: amountNum,
        date: date || undefined,
        note: note || null,
      });
      toast.success("Contribution added!");
      setAmount("");
      setDate("");
      setNote("");
      await load();
      onChanged();
    } catch (err) {
      console.error("Error adding contribution:", err);
      toast.error(extractErrorMessage(err, "Failed to add contribution."));
    } finally {
      setAdding(false);
    }
  };

  const handleDeleteContribution = async (contributionId: string) => {
    if (!goalId || deletingId) return;
    setDeletingId(contributionId);
    try {
      await deleteContribution(goalId, contributionId);
      toast.success("Contribution deleted.");
      await load();
      onChanged();
    } catch (err) {
      console.error("Error deleting contribution:", err);
      toast.error(extractErrorMessage(err, "Failed to delete contribution."));
    } finally {
      setDeletingId(null);
    }
  };

  // Same reasoning as GoalForm/BudgetForm — ignore dismissal while a
  // contribution add/delete is in flight, so a stale request can't resolve
  // against a dialog since reopened for a different goal.
  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && busy) return;
    onOpenChange(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{goal ? goal.name : "Goal details"}</DialogTitle>
        </DialogHeader>

        {loading ? (
          <LoadingState label="Loading goal..." rows={3} />
        ) : error ? (
          <div className="text-sm text-danger">{error}</div>
        ) : goal ? (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <div className="h-2 w-full overflow-hidden rounded-pill bg-surface-alt">
                <div
                  className="h-full bg-success"
                  style={{ width: `${Math.min(goal.percentComplete, 100)}%` }}
                />
              </div>
              <span className="text-xs text-muted">
                {goal.contributed} / {goal.targetAmount} ({Math.round(goal.percentComplete)}%)
                {goal.isAchieved ? " — Achieved!" : ""}
              </span>
            </div>

            <form className="flex flex-wrap items-end gap-2" onSubmit={handleAddContribution}>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="contribution-amount">Amount</Label>
                <Input
                  id="contribution-amount"
                  type="number"
                  min="0"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-28"
                  disabled={busy}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="contribution-date">Date</Label>
                <Input
                  id="contribution-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-36"
                  disabled={busy}
                />
              </div>
              <div className="flex flex-1 flex-col gap-1.5">
                <Label htmlFor="contribution-note">Note (optional)</Label>
                <Input
                  id="contribution-note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. Bonus"
                  disabled={busy}
                />
              </div>
              <Button type="submit" disabled={busy}>
                {adding ? "Adding..." : "Add"}
              </Button>
            </form>

            <div className="max-h-64 overflow-y-auto">
              {goal.contributions.length === 0 ? (
                <p className="py-4 text-center text-sm text-muted">
                  No contributions logged yet.
                </p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-xs font-semibold uppercase tracking-wide text-muted">
                      <th className="py-2">Date</th>
                      <th className="py-2">Amount</th>
                      <th className="py-2">Note</th>
                      <th className="py-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {goal.contributions.map((c) => (
                      <tr key={c.id}>
                        <td className="py-2 text-muted">
                          {new Date(c.date).toLocaleDateString()}
                        </td>
                        <td className="py-2 font-medium text-foreground">{c.amount}</td>
                        <td className="py-2 text-muted">{c.note || "—"}</td>
                        <td className="py-2 text-right">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => handleDeleteContribution(c.id)}
                            disabled={deletingId === c.id}
                            aria-label="Delete contribution"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        ) : null}

        <DialogFooter>
          <Button variant="secondary" onClick={() => handleOpenChange(false)} disabled={busy}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default GoalDetailDialog;
