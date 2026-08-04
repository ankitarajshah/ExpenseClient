import React, { useState } from "react";
import moment from "moment";
import { motion } from "framer-motion";
import {
  Hourglass,
  CheckCircle2,
  Clock,
  Pencil,
  Eye,
  AlertTriangle,
} from "lucide-react";
import PaginationControls from "../components/PaginationControls";
import LoadingState from "../components/LoadingState";
import EmptyState from "../components/EmptyState";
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

const STATUS_META: Record<
  string,
  { icon: typeof Hourglass; badgeVariant: BadgeProps["variant"]; label: string }
> = {
  pending: { icon: Hourglass, badgeVariant: "warning", label: "Pending" },
  completed: { icon: CheckCircle2, badgeVariant: "success", label: "Completed" },
  later: { icon: Clock, badgeVariant: "info", label: "Later" },
};

type Category = {
  id: string;
  name: string;
  parentId: string;
  parent?: {
    id: string;
    name: string;
  };
};
type Account = {
  id: string;
  name: string;
  accNumber: string;
};
type Person = {
  id: string;
  name: string;
  personId: string;
};
type Transaction = {
  id: string;
  title: string;
  amount: number | null;
  categoryId: string[];
  date: string;
  transactionType: string | null;
  tags: string[];
  accountId: string;
  personId: string;
  status?: "pending" | "completed" | "later" | "all";
  category?: Category;
  account?: Account;
  person?: Person;
};

interface TransactionListProps {
  status: string;
  transactions: Transaction[];
  loading: boolean;
  error: string | null;
  onEdit: (id: string) => void;
  currentPage: number;
  limit: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  showPagination: boolean;
  onHandleLater: (id: string) => void;
}

const DetailRow: React.FC<{ label: string; value: React.ReactNode }> = ({
  label,
  value,
}) => (
  <div className="flex items-center justify-between gap-4 py-2.5 first:pt-0">
    <span className="text-sm text-muted">{label}</span>
    <span className="text-sm font-medium text-foreground text-right">
      {value ?? "N/A"}
    </span>
  </div>
);

const TransactionList: React.FC<TransactionListProps> = ({
  status,
  transactions,
  loading,
  error,
  onEdit,
  currentPage,
  limit,
  totalItems,
  onPageChange,
  showPagination,
  onHandleLater,
}) => {
  const [show, setShow] = useState(false);
  const [selectedTransaction, setSelectedTransaction] =
    useState<Transaction | null>(null);
  const handleClose = () => {
    setShow(false);
    setSelectedTransaction(null);
  };
  const handleShow = (transactions: Transaction) => {
    setShow(true);
    setSelectedTransaction(transactions);
  };

  if (loading) {
    return <LoadingState />;
  }

  if (error) {
    return (
      <div className="container mt-4">
        <div className="flex items-center gap-2 rounded-md border border-danger/20 bg-danger-bg px-4 py-3 text-sm text-danger">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      </div>
    );
  }
  const filteredTransactions =
    status === "all"
      ? transactions
      : transactions.filter((transaction) => transaction.status === status);
  return (
    <div className="container mt-md-4 mt-3 transaction-table-section">
      {filteredTransactions.length === 0 ? (
        <Card>
          <EmptyState />
        </Card>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          <Card className="overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr className="border-b border-border bg-surface-alt/60 text-left text-xs font-semibold uppercase tracking-wide text-muted">
                    <th scope="col" className="px-4 py-3">
                      Date
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Title
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Status
                    </th>
                    <th scope="col" className="px-4 py-3 text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredTransactions.map((transaction) => {
                    const meta =
                      STATUS_META[transaction.status ?? ""] ??
                      STATUS_META.pending;
                    const StatusIcon = meta.icon;
                    return (
                      <tr
                        key={transaction.id}
                        className="transition-colors duration-base hover:bg-surface-alt/50"
                      >
                        <td className="whitespace-nowrap px-4 py-3 text-muted">
                          {moment.utc(transaction.date).format("D MMM YYYY")}
                        </td>
                        <td className="px-4 py-3 font-medium text-foreground">
                          {transaction.title}
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={meta.badgeVariant}>
                            <StatusIcon className="h-3 w-3" />
                            {meta.label}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            {transaction.status !== "completed" ? (
                              <>
                                {(transaction.status === "pending" ||
                                  transaction.status === "later") && (
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8"
                                    onClick={() => onEdit(transaction.id)}
                                    title="Edit"
                                    aria-label="Edit transaction"
                                  >
                                    <Pencil className="h-4 w-4" />
                                  </Button>
                                )}
                                {transaction.status !== "later" && (
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8"
                                    onClick={() => onHandleLater(transaction.id)}
                                    title="Handle later"
                                    aria-label="Move to later"
                                  >
                                    <Clock className="h-4 w-4" />
                                  </Button>
                                )}
                              </>
                            ) : (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => handleShow(transaction)}
                                title="View details"
                                aria-label="View transaction details"
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                            )}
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

      {showPagination && totalItems > limit && (
        <div className="d-flex justify-content-center mt-3">
          <PaginationControls
            totalItems={totalItems}
            currentPage={currentPage}
            limit={limit}
            onPageChange={onPageChange}
          />
        </div>
      )}

      <Dialog
        open={show}
        onOpenChange={(open) => {
          if (!open) handleClose();
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Transaction details</DialogTitle>
          </DialogHeader>
          {selectedTransaction && (
            <div className="divide-y divide-border">
              <DetailRow label="Title" value={selectedTransaction.title} />
              <DetailRow
                label="Amount"
                value={selectedTransaction.amount ?? "N/A"}
              />
              <DetailRow
                label="Category"
                value={selectedTransaction.category?.name}
              />
              <DetailRow
                label="Category parent"
                value={selectedTransaction.category?.parent?.name}
              />
              <DetailRow
                label="Date"
                value={moment
                  .utc(selectedTransaction.date)
                  .format("DD/MM/YYYY")}
              />
              <DetailRow
                label="Transaction type"
                value={selectedTransaction.transactionType}
              />
              <DetailRow
                label="Account name"
                value={selectedTransaction.account?.name}
              />
              <DetailRow
                label="Person name"
                value={selectedTransaction.person?.name}
              />
            </div>
          )}
          <DialogFooter>
            <Button variant="secondary" onClick={handleClose}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TransactionList;
