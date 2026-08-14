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
import BudgetCategorySelect from "./BudgetCategorySelect";
import { createBudget, updateBudget } from "../services/api";

type Period = "weekly" | "monthly" | "yearly";

export type Budget = {
  id: string;
  name: string;
  amount: number;
  period: Period;
  categoryId: string | null;
  isActive: boolean;
};

interface BudgetFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  budget: Budget | null;
  onSaved: (budget: Budget) => void;
}

type FormData = {
  name: string;
  amount: string;
  period: Period;
  categoryId: string | null;
};

const EMPTY_FORM: FormData = { name: "", amount: "", period: "monthly", categoryId: null };

const selectClassName =
  "flex h-10 w-full rounded-sm border border-border-strong bg-surface px-3 py-2 text-sm text-foreground transition-colors duration-base focus-visible:outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:bg-surface-alt disabled:text-muted";

const BudgetForm: React.FC<BudgetFormProps> = ({ open, onOpenChange, budget, onSaved }) => {
  const [formData, setFormData] = useState<FormData>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFormData(
      budget
        ? {
            name: budget.name,
            amount: String(budget.amount),
            period: budget.period,
            categoryId: budget.categoryId,
          }
        : EMPTY_FORM
    );
  }, [open, budget]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      toast.error("Budget name is required.");
      return;
    }
    const amount = Number(formData.amount);
    if (!formData.amount || Number.isNaN(amount) || amount <= 0) {
      toast.error("Amount must be a positive number.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: formData.name.trim(),
        amount,
        period: formData.period,
        categoryId: formData.categoryId,
      };
      const saved = budget ? await updateBudget(budget.id, payload) : await createBudget(payload);
      toast.success(budget ? "Budget updated successfully!" : "Budget created successfully!");
      onSaved(saved);
      onOpenChange(false);
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        toast.error(error.response.data?.message || "Failed to save budget.");
      } else {
        toast.error("Failed to save budget.");
      }
    } finally {
      setSaving(false);
    }
  };

  // Radix's own dismiss paths (Escape, backdrop click, the dialog's built-in
  // X button) all call onOpenChange directly, bypassing the `disabled`
  // Cancel button below — without this guard, dismissing mid-save lets a
  // still-in-flight request's `onSaved`/`onOpenChange(false)` fire later and
  // clobber whatever the user has since opened this same dialog for.
  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && saving) return;
    onOpenChange(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{budget ? "Edit budget" : "Add budget"}</DialogTitle>
        </DialogHeader>
        <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="budget-name">Name</Label>
            <Input
              id="budget-name"
              value={formData.name}
              onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="e.g. Groceries"
              disabled={saving}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="budget-amount">Amount</Label>
            <Input
              id="budget-amount"
              type="number"
              min="0"
              step="0.01"
              value={formData.amount}
              onChange={(e) => setFormData((prev) => ({ ...prev, amount: e.target.value }))}
              placeholder="0.00"
              disabled={saving}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="budget-period">Period</Label>
            <select
              id="budget-period"
              className={selectClassName}
              value={formData.period}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, period: e.target.value as Period }))
              }
              disabled={saving}
            >
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Category</Label>
            <BudgetCategorySelect
              categoryId={formData.categoryId}
              onChange={(categoryId) => setFormData((prev) => ({ ...prev, categoryId }))}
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
              {saving ? "Saving..." : budget ? "Save changes" : "Create budget"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default BudgetForm;
