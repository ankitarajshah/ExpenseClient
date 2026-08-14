import React, { useEffect, useState } from "react";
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
import { createAccount, updateAccount, extractErrorMessage } from "../services/api";

export type AccountType = "cash" | "bank" | "credit_card";

export type Account = {
  id: string;
  name: string;
  accountType: AccountType;
  accNumber: string | null;
  openingBalance: number;
  creditLimit: number | null;
  paymentDueDay: number | null;
};

interface AccountFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  account: Account | null;
  onSaved: (account: Account) => void;
}

type FormData = {
  name: string;
  accountType: AccountType;
  accNumber: string;
  openingBalance: string;
  creditLimit: string;
  paymentDueDay: string;
};

const EMPTY_FORM: FormData = {
  name: "",
  accountType: "bank",
  accNumber: "",
  openingBalance: "0",
  creditLimit: "",
  paymentDueDay: "",
};

const selectClassName =
  "flex h-10 w-full rounded-sm border border-border-strong bg-surface px-3 py-2 text-sm text-foreground transition-colors duration-base focus-visible:outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:bg-surface-alt disabled:text-muted";

const AccountForm: React.FC<AccountFormProps> = ({ open, onOpenChange, account, onSaved }) => {
  const [formData, setFormData] = useState<FormData>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFormData(
      account
        ? {
            name: account.name,
            accountType: account.accountType,
            accNumber: account.accNumber ?? "",
            openingBalance: String(account.openingBalance),
            creditLimit: account.creditLimit != null ? String(account.creditLimit) : "",
            paymentDueDay: account.paymentDueDay != null ? String(account.paymentDueDay) : "",
          }
        : EMPTY_FORM
    );
  }, [open, account]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      toast.error("Account name is required.");
      return;
    }
    if (formData.accountType !== "cash" && !formData.accNumber.trim()) {
      toast.error("Account number is required.");
      return;
    }
    const openingBalance = Number(formData.openingBalance || "0");
    if (Number.isNaN(openingBalance)) {
      toast.error("Opening balance must be a number.");
      return;
    }
    let creditLimit: number | null = null;
    if (formData.accountType === "credit_card") {
      creditLimit = Number(formData.creditLimit);
      if (!formData.creditLimit || Number.isNaN(creditLimit) || creditLimit <= 0) {
        toast.error("Credit limit must be a positive number.");
        return;
      }
    }
    let paymentDueDay: number | null = null;
    if (formData.accountType === "credit_card" && formData.paymentDueDay) {
      paymentDueDay = Number(formData.paymentDueDay);
      if (Number.isNaN(paymentDueDay) || paymentDueDay < 1 || paymentDueDay > 31) {
        toast.error("Payment due day must be between 1 and 31.");
        return;
      }
    }

    setSaving(true);
    try {
      const payload = {
        name: formData.name.trim(),
        accountType: formData.accountType,
        accNumber: formData.accountType === "cash" ? null : formData.accNumber.trim(),
        openingBalance,
        creditLimit,
        paymentDueDay,
      };
      const saved = account
        ? await updateAccount(account.id, payload)
        : await createAccount(payload);
      toast.success(account ? "Account updated successfully!" : "Account created successfully!");
      onSaved(saved);
      onOpenChange(false);
    } catch (error) {
      toast.error(extractErrorMessage(error, "Failed to save account."));
    } finally {
      setSaving(false);
    }
  };

  // Same reasoning as BudgetForm: Radix's own dismiss paths bypass the
  // disabled Cancel button, so a mid-save dismiss must be blocked here too.
  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && saving) return;
    onOpenChange(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{account ? "Edit account" : "Add account"}</DialogTitle>
        </DialogHeader>
        <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="account-name">Name</Label>
            <Input
              id="account-name"
              value={formData.name}
              onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="e.g. Everyday Checking"
              disabled={saving}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="account-type">Type</Label>
            <select
              id="account-type"
              className={selectClassName}
              value={formData.accountType}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, accountType: e.target.value as AccountType }))
              }
              disabled={saving}
            >
              <option value="cash">Cash</option>
              <option value="bank">Bank</option>
              <option value="credit_card">Credit Card</option>
            </select>
          </div>

          {formData.accountType !== "cash" && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="account-number">Account number</Label>
              <Input
                id="account-number"
                value={formData.accNumber}
                onChange={(e) => setFormData((prev) => ({ ...prev, accNumber: e.target.value }))}
                placeholder="e.g. 1234"
                disabled={saving}
              />
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="account-opening-balance">
              {formData.accountType === "credit_card" ? "Opening balance owed" : "Opening balance"}
            </Label>
            <Input
              id="account-opening-balance"
              type="number"
              step="0.01"
              value={formData.openingBalance}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, openingBalance: e.target.value }))
              }
              placeholder="0.00"
              disabled={saving}
            />
          </div>

          {formData.accountType === "credit_card" && (
            <>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="account-credit-limit">Credit limit</Label>
                <Input
                  id="account-credit-limit"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.creditLimit}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, creditLimit: e.target.value }))
                  }
                  placeholder="0.00"
                  disabled={saving}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="account-due-day">Payment due day (optional)</Label>
                <Input
                  id="account-due-day"
                  type="number"
                  min="1"
                  max="31"
                  value={formData.paymentDueDay}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, paymentDueDay: e.target.value }))
                  }
                  placeholder="e.g. 15"
                  disabled={saving}
                />
              </div>
            </>
          )}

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
              {saving ? "Saving..." : account ? "Save changes" : "Create account"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AccountForm;
