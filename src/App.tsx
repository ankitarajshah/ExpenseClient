import React, { useCallback, useEffect, useState } from "react";
import {
  Routes,
  Route,
  useNavigate,
  NavLink,
  useLocation,
} from "react-router-dom";
import { useTab } from "./contexts/TabContext";
import Dashboard from "./pages/Dashboard";
import TransactionList from "./pages/TransactionList";
import TransactionForm from "./pages/TransactionForm";
import AccountList from "./pages/AccountList";
import BudgetList from "./pages/BudgetList";
import GoalList from "./pages/GoalList";
import SettingsPanel from "./pages/SettingsPanel";
import AdminPanel from "./pages/admin/AdminPanel";
import AdminRoute from "./components/AdminRoute";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import axios from "axios";
import BulkInsertForm from "./components/BulkInsertForm";
import TransactionFilter from "./components/TransactionSearch";
import AppShell from "./layouts/AppShell";
import LoadingState from "./components/LoadingState";
import EmptyState from "./components/EmptyState";
import { useTheme } from "./contexts/ThemeContext";
import { API_TRANSACTIONS_URL } from "./services/api";
import ProtectedRoute from "./components/ProtectedRoute";
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import ForgotPassword from "./pages/auth/ForgotPassword";
import ResetPassword from "./pages/auth/ResetPassword";
import VerifyEmail from "./pages/auth/VerifyEmail";

type TabNames = "all" | "pending" | "completed" | "later";

const API_URL = API_TRANSACTIONS_URL;

const INITIAL_PAGINATION = {
  currentPage: 1,
  limit: 10,
  totalItems: 0,
  totalPages: 0,
};

type PaginationState = Record<TabNames, typeof INITIAL_PAGINATION>;

type TransactionsState = Record<TabNames, any[]>;
type TabLoadingState = Record<TabNames, boolean>;
type TabErrorState = Record<TabNames, string | null>;

type TransactionTabProps = {
  status: TabNames;
  transactions: TransactionsState;
  pagination: PaginationState;
  loading: TabLoadingState;
  error: TabErrorState;
  onPageChange: (tab: TabNames, page: number) => void;
  onEdit: (id: string) => void;
  onHandleLater: (id: string) => Promise<void>;
};

const TransactionTab: React.FC<TransactionTabProps> = ({
  status,
  transactions,
  pagination,
  loading,
  error,
  onPageChange,
  onEdit,
  onHandleLater,
}) => {
  const paginationData = pagination[status];
  const { currentPage, totalItems, limit } = paginationData;
  // Scoped to this tab's own slice of state — previously these were single
  // shared variables, so a concurrent search across all four tabs (see
  // handleSearchResult) let whichever tab's response resolved last clobber
  // what every other tab displayed, regardless of which tab was active.
  const tabTransactions = transactions[status];
  const isLoading = loading[status];
  const tabError = error[status];

  return (
    <>
      {isLoading ? (
        <LoadingState />
      ) : tabError ? (
        <div className="container mt-4">
          <div className="alert alert-danger text-center mx-auto">
            {tabError}
          </div>
        </div>
      ) : tabTransactions.length > 0 ? (
        <TransactionList
          status={status}
          transactions={tabTransactions}
          currentPage={currentPage}
          limit={limit}
          totalItems={totalItems}
          onPageChange={(page) => onPageChange(status, page)}
          onEdit={onEdit}
          showPagination={totalItems > limit}
          loading={isLoading}
          error={tabError}
          onHandleLater={onHandleLater}
        />
      ) : (
        <div className="container mt-4">
          <EmptyState
            title="No transactions found"
            message={`There are no ${
              status === "all" ? "" : status + " "
            }transactions yet. Add one to get started.`}
          />
        </div>
      )}
    </>
  );
};

// Everything that requires a logged-in session — the sidebar/top-nav shell,
// tab bar, search, and all transaction/category/bulk-insert pages. Mounted
// under ProtectedRoute by the top-level `App` component below.
const AuthenticatedApp: React.FC = () => {
  const { activeTab, setActiveTab, page: savedPage, setPage } = useTab();
  const { darkMode } = useTheme();
  // Per-tab, mirroring `pagination` below — a flat, shared array here used
  // to let a concurrent multi-tab search race clobber the displayed tab's
  // data with whichever other tab's response happened to resolve last.
  const [transactions, setTransactions] = useState<TransactionsState>({
    all: [],
    pending: [],
    completed: [],
    later: [],
  });
  // Seeded from TabContext's persisted per-tab page (localStorage) so a
  // browser reload lands back where the user left off, instead of always
  // resetting to page 1.
  const [pagination, setPagination] = useState<
    Record<TabNames, typeof INITIAL_PAGINATION>
  >({
    all: { ...INITIAL_PAGINATION, currentPage: savedPage.all },
    pending: { ...INITIAL_PAGINATION, currentPage: savedPage.pending },
    completed: { ...INITIAL_PAGINATION, currentPage: savedPage.completed },
    later: { ...INITIAL_PAGINATION, currentPage: savedPage.later },
  });
  const [loading, setLoading] = useState<TabLoadingState>({
    all: false,
    pending: false,
    completed: false,
    later: false,
  });
  const [error, setError] = useState<TabErrorState>({
    all: null,
    pending: null,
    completed: null,
    later: null,
  });
  const [showTabs, setShowTabs] = useState(true);

  const [showSearch, setShowSearch] = useState<boolean>(false);
  const [isInFormMode, setIsInFormMode] = useState<boolean>(false);

  const [searchQuery, setSearchQuery] = useState<string>("");
  const navigate = useNavigate();
  const location = useLocation();

  // useCallback with an empty dependency array — it only closes over
  // setPagination (a stable setState setter), so it never actually needs to
  // change. Without this it was a fresh function every render, which in turn
  // made every callback that listed it as a dependency (fetchTransactions
  // below) recreate itself every render too, for no benefit.
  const updatePagination = useCallback(
    (tab: TabNames, data: Partial<typeof INITIAL_PAGINATION>) => {
      setPagination((prev) => ({
        ...prev,
        [tab]: {
          ...prev[tab],
          ...data,
        },
      }));
    },
    []
  );

  const fetchTransactions = useCallback(
    async (tab: TabNames, page: number, query: string = ""): Promise<boolean> => {
      setLoading((prev) => ({ ...prev, [tab]: true }));
      setError((prev) => ({ ...prev, [tab]: null }));

      try {
        const { limit } = pagination[tab];

        const response = await axios.get(API_URL, {
          params: { status: tab, page, limit, query },
        });

        if (response.data.success) {
          const result = response.data.result;

          // For "all", use flat structure; for others, access via key
          const responseData = tab === "all" ? result : result[tab];

          const { transactions: tabTransactions, totalItems, totalPages, currentPage } =
            responseData;

          setTransactions((prev) => ({ ...prev, [tab]: tabTransactions }));
          updatePagination(tab, { currentPage, totalItems, totalPages });

          // Handle empty page (e.g. if last item was deleted)
          if (tabTransactions.length === 0 && currentPage > 1 && totalPages > 0) {
            const prevPage = Math.max(currentPage - 1, 1);
            if (prevPage !== currentPage) {
              return fetchTransactions(tab, prevPage, query);
            }
          }
          return true;
        } else {
          throw new Error("Unexpected data format.");
        }
      } catch (err) {
        setError((prev) => ({ ...prev, [tab]: "Error fetching transactions." }));
        console.error(err);
        return false;
      } finally {
        setLoading((prev) => ({ ...prev, [tab]: false }));
      }
    },
    [pagination, updatePagination]
  );

  const handleSearchResult = async (query: string) => {
    setSearchQuery(query);

    try {
      const allTabs: TabNames[] = ["all", "pending", "completed", "later"];
      // fetchTransactions resolves `false` (never rejects) on a per-tab
      // failure, so `Promise.all` here always resolved and the success
      // toast used to fire unconditionally — even when every tab's request
      // had actually failed. Checking the results explicitly instead of
      // relying on a catch block that could never trigger.
      const results = await Promise.all(
        allTabs.map((tab) =>
          fetchTransactions(tab, pagination[tab]?.currentPage || 1, query)
        )
      );

      if (results.every(Boolean)) {
        toast.success("Search completed.");
      } else if (results.some(Boolean)) {
        toast.warning("Search completed, but some tabs failed to load.");
      } else {
        toast.error("Error fetching search results. Please try again.");
      }
    } catch (error) {
      console.error("Error fetching search results:", error);
      toast.error("Error fetching search results. Please try again.");
    }
  };

  const handleTabChange = useCallback(
    (tab: TabNames) => {
      setActiveTab(tab);
      setShowTabs(true);
      localStorage.setItem("tabc", tab);
      updatePagination(tab, { currentPage: 1 });
      // fetchTransactions(tab, 1, searchQuery);
      navigate(`/${tab}`);
    },
    // `activeTab` isn't read in the body above — `navigate` (stable per
    // router instance) and `setActiveTab` (a raw useState setter) don't
    // need to be listed either, since neither is ever recreated.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  useEffect(() => {
    const pathname = location.pathname;

    const path = pathname.split("/")[1]; // Get the first part after '/'
    const validTabs: TabNames[] = ["all", "pending", "completed", "later"];

    const isFormPage =
      pathname === "/" ||
      pathname.startsWith("/transaction-form") ||
      pathname.startsWith("/bulkInsert") ||
      pathname.startsWith("/budgets") ||
      pathname.startsWith("/goals") ||
      pathname.startsWith("/accounts") ||
      pathname.startsWith("/settings") ||
      pathname.startsWith("/admin");

    setShowTabs(!isFormPage);
    setIsInFormMode(isFormPage);
    if (isFormPage && showSearch) {
      setShowSearch(false);
    }

    const selectedTab: TabNames = validTabs.includes(path as TabNames)
      ? (path as TabNames)
      : "pending";

    if (selectedTab !== activeTab) {
      setActiveTab(selectedTab);
      updatePagination(selectedTab, { currentPage: 1 });
    }

    // Fetch transactions only if there's pagination data
    const currentPage = pagination[selectedTab]?.currentPage;
    if (currentPage !== undefined) {
      fetchTransactions(selectedTab, currentPage, searchQuery);
    }
    // Deliberately NOT adding `activeTab`/`fetchTransactions`/`pagination`/
    // `setActiveTab`/`showSearch` per the exhaustive-deps suggestion:
    // `fetchTransactions` calls `updatePagination`, which changes
    // `pagination` — if either were in this array, every fetch would alter
    // a dependency and re-fire this effect, causing an infinite refetch
    // loop. This effect is meant to run only when the URL or the search
    // query actually changes; the values it reads inside are always the
    // current ones at that moment already.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location, searchQuery]);

  const handleLater = async (id: string) => {
    setShowTabs(false);
    setLoading((prev) => ({ ...prev, [activeTab]: true }));
    setError((prev) => ({ ...prev, [activeTab]: null }));
    try {
      const response = await axios.put(`${API_URL}/${id}`, { status: "later" });
      if (response.data.success) {
        toast.success("Transaction moved to 'Later' successfully!");

        const currentTab = activeTab;
        const newTotalItems = pagination[currentTab]?.totalItems - 1;
        const newTotalPages = Math.ceil(
          newTotalItems / pagination[currentTab]?.limit
        );
        const newCurrentPage = Math.max(
          1,
          Math.min(pagination[currentTab]?.currentPage, newTotalPages)
        );

        updatePagination(currentTab, {
          currentPage: newCurrentPage,
          totalItems: newTotalItems,
          totalPages: newTotalPages,
        });

        fetchTransactions(currentTab, newCurrentPage, searchQuery);
        setIsInFormMode(false);
        setShowTabs(true);
        navigate(`/${currentTab}`, { replace: true });
      } else {
        throw new Error("Failed to update the transaction status.");
      }
    } catch (err) {
      setError((prev) => ({ ...prev, [activeTab]: "Error updating transaction status." }));
      toast.error("Error updating transaction.");
    } finally {
      setLoading((prev) => ({ ...prev, [activeTab]: false }));
    }
  };
  const handleEdit = (id: string) => {
    navigate(`/transaction-form/${id}`);
    setIsInFormMode(true);
    setShowTabs(false);
  };
  const clearSearch = () => {
    const currentTab = activeTab;
    setPagination({
      ...pagination,
      [currentTab]: { ...INITIAL_PAGINATION },
    });
    setTransactions((prev) => ({ ...prev, [currentTab]: [] }));
    setSearchQuery("");
    setShowSearch(false);
    // Use the just-reset page directly rather than reading back from
    // `pagination` state, which hasn't been updated yet (setPagination is async).
    fetchTransactions(activeTab, INITIAL_PAGINATION.currentPage, "");
  };

  const handlePageChange = (tab: TabNames, page: number) => {
    const totalItems = pagination[tab]?.totalItems || 0;
    const limit = pagination[tab]?.limit || 10;
    const totalPages = limit > 0 ? Math.ceil(totalItems / limit) : 0;
    const validPage = Math.min(Math.max(page, 1), totalPages);
    setPage(tab, validPage);
    fetchTransactions(tab, validPage, searchQuery);
    updatePagination(tab, {
      currentPage: validPage,
      totalItems,
      totalPages,
    });
  };

  return (
    <AppShell
      onSearch={() => {
        const isFormPage =
          location.pathname === "/" ||
          location.pathname.startsWith("/transaction-form") ||
          location.pathname.startsWith("/bulkInsert") ||
          location.pathname.startsWith("/budgets") ||
          location.pathname.startsWith("/goals") ||
          location.pathname.startsWith("/accounts") ||
          location.pathname.startsWith("/settings") ||
          location.pathname.startsWith("/admin");

        if (!isFormPage) {
          setShowSearch(true);
        }
      }}
    >
      <ToastContainer theme={darkMode ? "dark" : "light"} />
      {showSearch && !isInFormMode && (
        <div>
          <TransactionFilter
            clearSearch={clearSearch}
            fetchTransactions={fetchTransactions}
            pagination={pagination}
            onSuccess={() => {
              setShowSearch(false);
            }}
            activeTab={activeTab}
            onSearchResult={handleSearchResult}
          />
        </div>
      )}

      {!isInFormMode && showTabs && (
        <div className="container nav nav-tabs mt-3 d-flex gap-2 text-end align-items-center justify-content-between flex-wrap ">
          <div className="d-flex flex-wrap text-end align-items-center">
            {(["all", "pending", "completed", "later"] as TabNames[]).map(
              (tab) => (
                <NavLink
                  key={tab}
                  to={`/${tab}`}
                  className={({ isActive }) =>
                    `nav-item nav-link ${isActive ? "active" : ""}`
                  }
                  onClick={() => handleTabChange(tab)}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </NavLink>
              )
            )}
          </div>
        </div>
      )}

      <Routes>
        <Route
          path="/:status"
          element={
            <TransactionTab
              status={activeTab}
              transactions={transactions}
              pagination={pagination}
              loading={loading}
              error={error}
              onPageChange={handlePageChange}
              onEdit={handleEdit}
              onHandleLater={handleLater}
              key={activeTab}
            />
          }
        />
        <Route path="/" element={<Dashboard />} />

        <Route path="/accounts" element={<AccountList />} />
        <Route path="/budgets" element={<BudgetList />} />
        <Route path="/goals" element={<GoalList />} />
        <Route path="/settings" element={<SettingsPanel />} />
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AdminPanel />
            </AdminRoute>
          }
        />

        <Route
          path="/bulkInsert"
          element={
            <BulkInsertForm
              fetchTransactions={fetchTransactions}
              pagination={pagination}
              onSuccess={() => {
                navigate("/pending");
              }}
            />
          }
        />

        <Route
          path="/transaction-form"
          element={
            <TransactionForm
              onTransactionUpdated={() => {
                if (activeTab) {
                  fetchTransactions(
                    activeTab,
                    pagination[activeTab]?.currentPage || 1
                  );
                }
              }}
              onSuccess={() => {
                setShowTabs(true);
                setIsInFormMode(false);
                navigate("/all");
              }}
              setShowTabs={setShowTabs}
              setIsInFormMode={setIsInFormMode}
            />
          }
        />
        <Route
          path="/transaction-form/:id"
          element={
            <TransactionForm
              key={location.pathname}
              onTransactionUpdated={() => {
                if (activeTab) {
                  fetchTransactions(
                    activeTab,
                    pagination[activeTab]?.currentPage || 1
                  );
                }
              }}
              onSuccess={() => {
                setShowTabs(true);
                setIsInFormMode(false);
                navigate("/all");
              }}
              setShowTabs={setShowTabs}
              setIsInFormMode={setIsInFormMode}
            />
          }
        />
      </Routes>
    </AppShell>
  );
};

// Routing root: public auth pages render standalone (no sidebar/shell —
// they're full-screen), everything else requires a session.
const App: React.FC = () => {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password/:token" element={<ResetPassword />} />
      <Route path="/verify-email/:token" element={<VerifyEmail />} />
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <AuthenticatedApp />
          </ProtectedRoute>
        }
      />
    </Routes>
  );
};

export default App;
