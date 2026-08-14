import React, { useEffect, useState } from "react";
import { usePlaidLink } from "react-plaid-link";
import { toast } from "react-toastify";
import { Landmark, Link2, RefreshCw, Trash2 } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/ui/card";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../../components/ui/dialog";
import LoadingState from "../../components/LoadingState";
import EmptyState from "../../components/EmptyState";
import {
  createPlaidLinkToken,
  exchangePlaidPublicToken,
  fetchPlaidItems,
  syncPlaidTransactions,
  removePlaidItem,
  extractErrorMessage,
  logApiError,
} from "../../services/api";
import { formatCurrency } from "../../lib/format";

type PlaidItem = {
  id: string;
  institutionName: string | null;
  status: "active" | "error";
  createdAt: string;
};

type PlaidTransaction = {
  id: string;
  plaidItemId: string;
  name: string;
  amount: number;
  date: string;
  pending: boolean;
};

const BankConnectionsTab: React.FC = () => {
  const [items, setItems] = useState<PlaidItem[]>([]);
  const [transactions, setTransactions] = useState<PlaidTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [linkToken, setLinkToken] = useState<string | null>(null);
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [removingItem, setRemovingItem] = useState<PlaidItem | null>(null);
  const [removing, setRemoving] = useState(false);

  // No `loading` toggle here — used to refresh after connect/sync/remove,
  // where blanking the whole list (including every *other* untouched item)
  // to a "Loading bank connections..." skeleton for a single-item change
  // was a jarring flicker. `load()` below is the only caller that should
  // show that skeleton, since it's the real first-paint case.
  const refresh = async () => {
    try {
      const data = await fetchPlaidItems();
      setItems(data.items ?? []);
      setTransactions(data.transactions ?? []);
    } catch (err) {
      logApiError("Error loading Plaid items:", err);
      setError("Failed to load bank connections.");
    }
  };

  const load = async () => {
    setLoading(true);
    setError(null);
    await refresh();
    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { open, ready } = usePlaidLink({
    token: linkToken,
    onSuccess: async (publicToken) => {
      if (!publicToken) return;
      try {
        await exchangePlaidPublicToken(publicToken);
        toast.success("Bank connected (sandbox).");
        await refresh();
      } catch (err) {
        toast.error(extractErrorMessage(err, "Failed to link bank account."));
      } finally {
        setLinkToken(null);
      }
    },
    onExit: () => setLinkToken(null),
  });

  // Plaid Link only opens once its script has finished loading (`ready`),
  // which happens asynchronously after the token is set — this fires the
  // moment both are true instead of trying to call `open()` synchronously
  // from the button click, when `ready` is often still false.
  useEffect(() => {
    if (linkToken && ready) open();
  }, [linkToken, ready, open]);

  // If Plaid's Link script never finishes loading (blocked network, ad
  // blocker), `ready` never becomes true, `open()` above never fires, and
  // linkToken is only ever cleared from onSuccess/onExit — both of which
  // require Link to have actually opened. Without this, the Connect button
  // stays disabled forever with no error and no way to retry. Any run where
  // linkToken changes (a real open, a success, an exit) cancels this via the
  // cleanup before it can fire.
  useEffect(() => {
    if (!linkToken) return;
    const timeoutId = window.setTimeout(() => {
      toast.error("Bank connection took too long to load. Please try again.");
      setLinkToken(null);
    }, 10000);
    return () => window.clearTimeout(timeoutId);
  }, [linkToken]);

  const handleConnect = async () => {
    setConnecting(true);
    try {
      const token = await createPlaidLinkToken();
      setLinkToken(token);
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to start bank connection."));
    } finally {
      setConnecting(false);
    }
  };

  const handleSync = async (itemId: string) => {
    setSyncingId(itemId);
    try {
      const result = await syncPlaidTransactions(itemId);
      toast.success(`Synced ${result.synced} sandbox transaction(s).`);
      await refresh();
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to sync transactions."));
    } finally {
      setSyncingId(null);
    }
  };

  const handleRemove = async () => {
    if (!removingItem || removing) return;
    setRemoving(true);
    try {
      await removePlaidItem(removingItem.id);
      toast.success("Bank connection removed.");
      await refresh();
    } catch (err) {
      toast.error(extractErrorMessage(err, "Failed to remove bank connection."));
    } finally {
      setRemoving(false);
      setRemovingItem(null);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <p className="max-w-2xl text-sm text-muted">
          Connect a bank via Plaid's free Sandbox environment to preview real bank-statement
          syncing. This always returns synthetic test data — it never touches a real account
          and never affects your actual balances or budgets.
        </p>
        <Button onClick={handleConnect} disabled={connecting || !!linkToken}>
          <Link2 className="h-4 w-4" />
          {connecting || linkToken ? "Connecting..." : "Connect a bank (sandbox)"}
        </Button>
      </div>

      {loading ? (
        <LoadingState label="Loading bank connections..." />
      ) : error ? (
        <div className="flex items-center gap-2 rounded-md border border-danger/20 bg-danger-bg px-4 py-3 text-sm text-danger">
          {error}
        </div>
      ) : items.length === 0 ? (
        <Card>
          <EmptyState
            title="No bank connections"
            message="Connect a sandbox bank to preview bank-statement syncing."
            icon={Landmark}
          />
        </Card>
      ) : (
        <div className="flex flex-col gap-4">
          {items.map((item) => {
            const itemTransactions = transactions
              .filter((t) => t.plaidItemId === item.id)
              .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
            return (
              <Card key={item.id} className="rounded-2xl shadow-md">
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary-light text-primary">
                      <Landmark className="h-4 w-4" />
                    </span>
                    {item.institutionName ?? "Sandbox institution"}
                    <Badge variant={item.status === "active" ? "success" : "danger"}>
                      {item.status === "active" ? "Active" : "Error"}
                    </Badge>
                  </CardTitle>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => handleSync(item.id)}
                      disabled={syncingId === item.id}
                      title="Sync transactions"
                      aria-label="Sync transactions"
                    >
                      <RefreshCw
                        className={`h-4 w-4 ${syncingId === item.id ? "animate-spin" : ""}`}
                      />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => setRemovingItem(item)}
                      title="Remove"
                      aria-label="Remove bank connection"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  {itemTransactions.length === 0 ? (
                    <p className="py-4 text-center text-sm text-muted">
                      No synced transactions yet — click Sync above.
                    </p>
                  ) : (
                    <div className="flex flex-col gap-2">
                      <p className="text-xs font-medium uppercase tracking-wide text-muted">
                        Sandbox test data — not real transactions
                      </p>
                      <div className="divide-y divide-border">
                        {itemTransactions.map((t) => (
                          <div key={t.id} className="flex items-center justify-between py-2 text-sm">
                            <div className="min-w-0">
                              <p className="truncate font-medium text-foreground">{t.name}</p>
                              <p className="text-xs text-muted">
                                {new Date(t.date).toLocaleDateString()}
                                {t.pending ? " · Pending" : ""}
                              </p>
                            </div>
                            <span className="font-medium text-foreground">
                              {formatCurrency(t.amount)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog
        open={!!removingItem}
        onOpenChange={(open) => {
          if (!open && !removing) setRemovingItem(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove bank connection</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted">
            Remove "{removingItem?.institutionName ?? "this connection"}" and its synced sandbox
            transactions? This cannot be undone.
          </p>
          <DialogFooter>
            <Button
              variant="secondary"
              onClick={() => setRemovingItem(null)}
              disabled={removing}
            >
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleRemove} disabled={removing}>
              {removing ? "Removing..." : "Remove"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default BankConnectionsTab;
