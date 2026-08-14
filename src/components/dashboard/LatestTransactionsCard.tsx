import React from "react";
import { Link } from "react-router-dom";
import { Receipt } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "../ui/card";
import { Badge } from "../ui/badge";
import { formatCurrency } from "../../lib/format";

export type LatestTransaction = {
  id: string;
  title: string;
  amount: number | null;
  date: string;
  transactionType: string | null;
  accountName: string | null;
};

// "Debit"/"Credit" are this app's real transactionType values (see
// transaction model) — labeled as Expense/Income here to match the
// reference's terminology without changing the underlying data.
const TYPE_META: Record<string, { label: string; variant: "danger" | "success" }> = {
  Debit: { label: "Expense", variant: "danger" },
  Credit: { label: "Income", variant: "success" },
};

const LatestTransactionsCard: React.FC<{ transactions: LatestTransaction[] }> = ({
  transactions,
}) => (
  <Card className="rounded-2xl shadow-md lg:col-span-2">
    <CardHeader>
      <CardTitle className="flex items-center gap-2 text-base">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary-light text-primary">
          <Receipt className="h-4 w-4" />
        </span>
        Latest Transactions
      </CardTitle>
    </CardHeader>
    <CardContent className="pt-0">
      {transactions.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted">No transactions yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
                <th className="pb-2 pr-4 font-medium">Name</th>
                <th className="pb-2 pr-4 font-medium">Date</th>
                <th className="pb-2 pr-4 font-medium">Account</th>
                <th className="pb-2 pr-4 font-medium">Amount</th>
                <th className="pb-2 font-medium">Type</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {transactions.map((t) => {
                const typeMeta = t.transactionType ? TYPE_META[t.transactionType] : undefined;
                return (
                  <tr key={t.id} className="transition-colors duration-base hover:bg-surface-alt">
                    <td className="max-w-[160px] truncate py-2.5 pr-4 font-medium text-foreground">
                      <Link to={`/transaction-form/${t.id}`} className="hover:underline">
                        {t.title}
                      </Link>
                    </td>
                    <td className="whitespace-nowrap py-2.5 pr-4 text-muted">
                      {new Date(t.date).toLocaleDateString()}
                    </td>
                    <td className="whitespace-nowrap py-2.5 pr-4 text-muted">
                      {t.accountName ?? "—"}
                    </td>
                    <td className="whitespace-nowrap py-2.5 pr-4 font-medium text-foreground">
                      {t.amount !== null ? formatCurrency(t.amount) : "—"}
                    </td>
                    <td className="whitespace-nowrap py-2.5">
                      {typeMeta ? (
                        <Badge variant={typeMeta.variant}>{typeMeta.label}</Badge>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </CardContent>
  </Card>
);

export default LatestTransactionsCard;
