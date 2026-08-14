import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { startOfMonth, endOfMonth, subMonths, format, differenceInCalendarDays } from "date-fns";
import { Wallet, TrendingDown, PiggyBank, Target, Landmark } from "lucide-react";
import LoadingState from "../components/LoadingState";
import { StatTile } from "../components/StatTile";
import MoneyFlowCard, { type MonthFlow } from "../components/dashboard/MoneyFlowCard";
import SpendingBreakdownCard, {
  type CategorySlice,
} from "../components/dashboard/SpendingBreakdownCard";
import UpcomingGoalsCard, { type UpcomingGoal } from "../components/dashboard/UpcomingGoalsCard";
import LatestTransactionsCard, {
  type LatestTransaction,
} from "../components/dashboard/LatestTransactionsCard";
import {
  API_TRANSACTIONS_URL,
  fetchAccounts,
  fetchBudgets,
  fetchGoals,
  logApiError,
} from "../services/api";
import { formatCurrency } from "../lib/format";

type Transaction = {
  id: string;
  title: string;
  amount: number | null;
  date: string;
  transactionType: string | null;
  status?: "pending" | "completed" | "later";
  category?: { id: string; name: string };
  account?: { id: string; name: string };
};

type Goal = {
  id: string;
  name: string;
  targetAmount: number;
  targetDate: string | null;
  isActive: boolean;
  contributed: number;
  isAchieved: boolean;
};

type Budget = {
  id: string;
  isActive: boolean;
  remaining: number;
};

type Account = {
  id: string;
  balance: number;
};

const MONTHS_OF_HISTORY = 5; // + current month = 6 bars, matching the reference chart's width
// Fetched once, unpaginated, and aggregated client-side — there's no
// reports/aggregation endpoint on the server yet. Same "fine at this app's
// real scale" tradeoff as AdminOverviewTab's fetch; revisit with a real
// backend aggregation if a user's transaction history grows past this cap.
const TRANSACTIONS_FETCH_LIMIT = 500;
const SPENDING_CATEGORY_CAP = 6;
const LATEST_TRANSACTIONS_COUNT = 6;
const UPCOMING_GOALS_COUNT = 4;

const Dashboard: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const [txRes, goalsRes, budgetsRes, accountsRes] = await Promise.all([
          axios.get(API_TRANSACTIONS_URL, {
            params: { status: "all", page: 1, limit: TRANSACTIONS_FETCH_LIMIT },
          }),
          fetchGoals(),
          fetchBudgets(),
          fetchAccounts(),
        ]);
        setTransactions(txRes.data?.result?.transactions ?? []);
        setGoals(goalsRes ?? []);
        setBudgets(budgetsRes ?? []);
        setAccounts(accountsRes ?? []);
      } catch (err) {
        logApiError("Error loading dashboard:", err);
        setError("Failed to load dashboard.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  // Dashboard takes no props and isn't memoized itself, and its ancestor
  // (AuthenticatedApp) holds fast-changing unrelated state (per-tab loading
  // flags, search query) — any of that changing while the user is on this
  // route used to redo all of this filtering/grouping/sorting from scratch
  // even though transactions/goals/budgets hadn't changed. Memoizing on
  // those three keeps it to real data changes only.
  const derived = useMemo(() => {
    const now = new Date();
    // "later" transactions are excluded from every money total below, mirroring
    // budgetService's own spent calculation (only completed/pending count) —
    // reusing that existing business rule rather than inventing a new one.
    const countedTransactions = transactions.filter((t) => t.status !== "later");

    const moneyFlow: MonthFlow[] = [];
    for (let i = MONTHS_OF_HISTORY; i >= 0; i--) {
      const monthDate = subMonths(now, i);
      const start = startOfMonth(monthDate);
      const end = endOfMonth(monthDate);
      const inMonth = countedTransactions.filter((t) => {
        const d = new Date(t.date);
        return d >= start && d <= end;
      });
      const income = inMonth
        .filter((t) => t.transactionType === "Credit")
        .reduce((sum, t) => sum + (t.amount ?? 0), 0);
      const expense = inMonth
        .filter((t) => t.transactionType === "Debit")
        .reduce((sum, t) => sum + (t.amount ?? 0), 0);
      moneyFlow.push({
        monthLabel: format(monthDate, "MMM"),
        net: income - expense,
        income,
        expense,
        isCurrent: i === 0,
      });
    }
    const thisMonth = moneyFlow[moneyFlow.length - 1];
    const lastMonth = moneyFlow[moneyFlow.length - 2];

    const percentDelta = (current: number, previous: number | undefined): number | null =>
      previous && previous > 0 ? Math.round(((current - previous) / previous) * 1000) / 10 : null;
    const incomeDelta = percentDelta(thisMonth.income, lastMonth?.income);
    const expenseDelta = percentDelta(thisMonth.expense, lastMonth?.expense);

    const activeGoals = goals.filter((g) => g.isActive);
    const goalsSaved = activeGoals.reduce((sum, g) => sum + g.contributed, 0);
    const activeBudgets = budgets.filter((b) => b.isActive);
    const budgetRemaining = activeBudgets.reduce((sum, b) => sum + b.remaining, 0);

    // Each account's `balance` is already signed correctly server-side
    // (accountService.computeBalance) — positive for cash/bank assets,
    // negative for what's owed on a credit card — so summing it directly
    // gives assets minus liabilities with no extra sign-handling here.
    const netWorth = accounts.reduce((sum, a) => sum + a.balance, 0);

    const monthStart = startOfMonth(now);
    const monthEnd = endOfMonth(now);
    const categoryTotals = new Map<string, number>();
    countedTransactions
      .filter((t) => t.transactionType === "Debit")
      .filter((t) => {
        const d = new Date(t.date);
        return d >= monthStart && d <= monthEnd;
      })
      .forEach((t) => {
        const name = t.category?.name ?? "Uncategorized";
        categoryTotals.set(name, (categoryTotals.get(name) ?? 0) + (t.amount ?? 0));
      });
    const spendingByCategory: CategorySlice[] = Array.from(categoryTotals.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, SPENDING_CATEGORY_CAP);

    const latestTransactions: LatestTransaction[] = [...transactions]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, LATEST_TRANSACTIONS_COUNT)
      .map((t) => ({
        id: t.id,
        title: t.title,
        amount: t.amount,
        date: t.date,
        transactionType: t.transactionType,
        accountName: t.account?.name ?? null,
      }));

    const upcomingGoals: UpcomingGoal[] = goals
      .filter((g) => g.targetDate && !g.isAchieved)
      .sort((a, b) => new Date(a.targetDate!).getTime() - new Date(b.targetDate!).getTime())
      .slice(0, UPCOMING_GOALS_COUNT)
      .map((g) => ({
        id: g.id,
        name: g.name,
        targetAmount: g.targetAmount,
        contributed: g.contributed,
        targetDate: g.targetDate!,
        daysLeft: differenceInCalendarDays(new Date(g.targetDate!), now),
      }));

    return {
      moneyFlow,
      thisMonth,
      incomeDelta,
      expenseDelta,
      goalsSaved,
      budgetRemaining,
      netWorth,
      spendingByCategory,
      latestTransactions,
      upcomingGoals,
    };
  }, [transactions, goals, budgets, accounts]);

  if (loading) {
    return <LoadingState label="Loading dashboard..." />;
  }
  if (error) {
    return (
      <div className="flex items-center gap-2 rounded-md border border-danger/20 bg-danger-bg px-4 py-3 text-sm text-danger">
        {error}
      </div>
    );
  }

  const {
    moneyFlow,
    thisMonth,
    incomeDelta,
    expenseDelta,
    goalsSaved,
    budgetRemaining,
    netWorth,
    spendingByCategory,
    latestTransactions,
    upcomingGoals,
  } = derived;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile
          label="Net worth"
          value={formatCurrency(netWorth)}
          icon={Landmark}
          tone={netWorth >= 0 ? "primary" : "danger"}
        />
        <StatTile
          label="This month income"
          value={formatCurrency(thisMonth.income)}
          icon={Wallet}
          tone="success"
          trend={incomeDelta !== null ? `${incomeDelta > 0 ? "+" : ""}${incomeDelta}%` : undefined}
          trendTone={incomeDelta !== null && incomeDelta < 0 ? "danger" : "success"}
        />
        <StatTile
          label="This month spending"
          value={formatCurrency(thisMonth.expense)}
          icon={TrendingDown}
          tone="danger"
          trend={expenseDelta !== null ? `${expenseDelta > 0 ? "+" : ""}${expenseDelta}%` : undefined}
          trendTone={expenseDelta !== null && expenseDelta > 0 ? "danger" : "success"}
        />
        <StatTile label="Goals saved" value={formatCurrency(goalsSaved)} icon={Target} tone="info" />
        <StatTile
          label="Budget remaining"
          value={formatCurrency(budgetRemaining)}
          icon={PiggyBank}
          tone="warning"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <MoneyFlowCard data={moneyFlow} />
        <UpcomingGoalsCard goals={upcomingGoals} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <LatestTransactionsCard transactions={latestTransactions} />
        <SpendingBreakdownCard data={spendingByCategory} />
      </div>
    </div>
  );
};

export default Dashboard;
