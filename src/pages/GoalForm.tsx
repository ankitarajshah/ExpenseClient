import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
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
import { createGoal, updateGoal } from "../services/api";

export type Goal = {
  id: string;
  name: string;
  targetAmount: number;
  targetDate: string | null;
  isActive: boolean;
};

interface GoalFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  goal: Goal | null;
  onSaved: (goal: Goal) => void;
}

type FormData = {
  name: string;
  targetAmount: string;
  targetDate: string;
};

const EMPTY_FORM: FormData = { name: "", targetAmount: "", targetDate: "" };

const GoalForm: React.FC<GoalFormProps> = ({ open, onOpenChange, goal, onSaved }) => {
  const [formData, setFormData] = useState<FormData>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFormData(
      goal
        ? {
            name: goal.name,
            targetAmount: String(goal.targetAmount),
            // <input type="date"> needs a bare YYYY-MM-DD value — the API
            // returns a full ISO datetime string.
            targetDate: goal.targetDate ? goal.targetDate.slice(0, 10) : "",
          }
        : EMPTY_FORM
    );
  }, [open, goal]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      toast.error("Goal name is required.");
      return;
    }
    const targetAmount = Number(formData.targetAmount);
    if (!formData.targetAmount || Number.isNaN(targetAmount) || targetAmount <= 0) {
      toast.error("Target amount must be a positive number.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: formData.name.trim(),
        targetAmount,
        targetDate: formData.targetDate || null,
      };
      const saved = goal ? await updateGoal(goal.id, payload) : await createGoal(payload);
      toast.success(goal ? "Goal updated successfully!" : "Goal created successfully!");
      onSaved(saved);
      onOpenChange(false);
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        toast.error(error.response.data?.message || "Failed to save goal.");
      } else {
        toast.error("Failed to save goal.");
      }
    } finally {
      setSaving(false);
    }
  };

  // See the identical guard in BudgetForm.tsx — Radix's own dismiss paths
  // (Escape, backdrop click, the built-in X button) all call onOpenChange
  // directly, bypassing the disabled Cancel button, so dismissal must be
  // ignored outright while a save is in flight.
  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && saving) return;
    onOpenChange(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{goal ? "Edit goal" : "Add goal"}</DialogTitle>
        </DialogHeader>
        <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="goal-name">Name</Label>
            <Input
              id="goal-name"
              value={formData.name}
              onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="e.g. Vacation fund"
              disabled={saving}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="goal-target-amount">Target amount</Label>
            <Input
              id="goal-target-amount"
              type="number"
              min="0"
              step="0.01"
              value={formData.targetAmount}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, targetAmount: e.target.value }))
              }
              placeholder="0.00"
              disabled={saving}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="goal-target-date">Target date (optional)</Label>
            <Input
              id="goal-target-date"
              type="date"
              value={formData.targetDate}
              onChange={(e) => setFormData((prev) => ({ ...prev, targetDate: e.target.value }))}
              disabled={saving}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              onClick={() => onOpenChange(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : goal ? "Save changes" : "Create goal"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default GoalForm;
