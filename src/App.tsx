import React, { useCallback, useEffect, useState } from "react";
import {
  Routes,
  Route,
  useNavigate,
  NavLink,
  useParams,
  useLocation,
  Navigate,
} from "react-router-dom";
import { useTab } from "./contexts/TabContext";
import TransactionList from "./pages/TransactionList";
import TransactionForm from "./pages/TransactionForm";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import axios from "axios";
import BulkInsertForm from "./components/BulkInsertForm";
import TransactionFilter from "./components/TransactionSearch";
import Navbar from "./components/NavBar";

type TabNames = "all" | "pending" | "completed" | "later";

const API_URL =
  process.env.REACT_APP_API_URL || "http://localhost:8000/api/transactions";

const INITIAL_PAGINATION = {
  currentPage: 1,
  limit: 10,
  totalItems: 0,
  totalPages: 0,
};

const App: React.FC = () => {
  const { id } = useParams();
  const { activeTab, setActiveTab, page, setPage } = useTab();
  const [transactions, setTransactions] = useState<any[]>([]);
  const [pagination, setPagination] = useState<
    Record<TabNames, typeof INITIAL_PAGINATION>
  >({
    all: { ...INITIAL_PAGINATION },
    pending: { ...INITIAL_PAGINATION },
    completed: { ...INITIAL_PAGINATION },
    later: { ...INITIAL_PAGINATION },
  });
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [showTabs, setShowTabs] = useState(true);

  const [showSearch, setShowSearch] = useState<boolean>(false);
  const [isInFormMode, setIsInFormMode] = useState<boolean>(false);

  const [searchQuery, setSearchQuery] = useState<string>("");
  const navigate = useNavigate();
  const location = useLocation();

  const updatePagination = (
    tab: TabNames,
    data: Partial<typeof INITIAL_PAGINATION>
  ) => {
    setPagination((prev) => ({
      ...prev,
      [tab]: {
        ...prev[tab],
        ...data,
      },
    }));
  };

  // const fetchTransactions = useCallback(
  //   async (tab: TabNames, page: number, query: string = "") => {
  //     setLoading(true);
  //     setError(null);

  //     try {
  //       const { limit } = pagination[tab];

  //       const response = await axios.get(API_URL, {
  //         params: { status: tab, page, limit, query },
  //       });

  //       if (response.data.success) {
  //         const { transactions, totalItems, totalPages, currentPage } =
  //           response.data.result[tab];
  //         console.log(transactions, "transactions");
  //         setTransactions(transactions);
  //         updatePagination(tab, { currentPage, totalItems, totalPages });

  //         if (transactions.length === 0 && currentPage > 1 && totalPages > 0) {
  //           const prevPage = Math.max(currentPage - 1, 1);
  //           if (prevPage !== currentPage) {
  //             await fetchTransactions(tab, prevPage, query);
  //           }
  //         }
  //       } else {
  //         throw new Error("Unexpected data format.");
  //       }
  //     } catch (err) {
  //       setError("Error fetching transactions.");
  //       console.error(err);
  //     } finally {
  //       setLoading(false);
  //     }
  //   },
  //   [pagination, updatePagination]
  // );

  const fetchTransactions = useCallback(
    async (tab: TabNames, page: number, query: string = "") => {
      setLoading(true);
      setError(null);

      try {
        const { limit } = pagination[tab];

        const response = await axios.get(API_URL, {
          params: { status: tab, page, limit, query },
        });

        if (response.data.success) {
          const result = response.data.result;

          // For "all", use flat structure; for others, access via key
          const responseData = tab === "all" ? result : result[tab];

          const { transactions, totalItems, totalPages, currentPage } =
            responseData;

          console.log(transactions, "transactions");
          setTransactions(transactions);
          updatePagination(tab, { currentPage, totalItems, totalPages });

          // Handle empty page (e.g. if last item was deleted)
          if (transactions.length === 0 && currentPage > 1 && totalPages > 0) {
            const prevPage = Math.max(currentPage - 1, 1);
            if (prevPage !== currentPage) {
              await fetchTransactions(tab, prevPage, query);
            }
          }
        } else {
          throw new Error("Unexpected data format.");
        }
      } catch (err) {
        setError("Error fetching transactions.");
        console.error(err);
      } finally {
        setLoading(false);
      }
    },
    [pagination, updatePagination]
  );

  const handleSearchResult = async (query: string) => {
    setSearchQuery(query);

    setError(null);

    try {
      const allTabs: TabNames[] = ["all", "pending", "completed", "later"];
      const requests = allTabs.map(async (tab) => {
        setSearchQuery(query);
        await fetchTransactions(tab, pagination[tab]?.currentPage || 1, query);
      });
      await Promise.all(requests);
      toast.success("Search completed.");
    } catch (error) {
      console.error("Error fetching search results:", error);
      toast.error("Error fetching search results. Please try again.");
      setError("Error fetching search results.");
    } finally {
      setLoading(false);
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
    [activeTab]
  );
  useEffect(() => {
    const pathname = location.pathname;

    const path = pathname.split("/")[1]; // Get the first part after '/'
    const validTabs: TabNames[] = ["all", "pending", "completed", "later"];

    const isFormPage =
      pathname.startsWith("/transaction-form") ||
      pathname.startsWith("/bulkInsert");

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
  }, [location, searchQuery]);

  // useEffect(() => {
  //   const path = location.pathname.split("/")[1] as TabNames;

  //   if (
  //     location.pathname.startsWith("/transaction-form") ||
  //     location.pathname.startsWith("/bulkInsert")
  //   ) {
  //     setShowTabs(false);
  //     setIsInFormMode(true);
  //   } else {
  //     setShowTabs(true);
  //     setIsInFormMode(false);
  //   }

  //   const validTab: TabNames = [
  //     "all",
  //     "pending",
  //     "completed",
  //     "later",
  //   ].includes(path)
  //     ? path
  //     : "pending";

  //   if (validTab !== activeTab) {
  //     setActiveTab(validTab);
  //     updatePagination(validTab, { currentPage: 1 });
  //   }

  //   if (pagination[validTab]?.currentPage !== undefined) {
  //     fetchTransactions(
  //       validTab,
  //       pagination[validTab].currentPage,
  //       searchQuery
  //     );
  //   }
  // }, [location, searchQuery]);

  const handleLater = async (id: string) => {
    setShowTabs(false);
    setLoading(true);
    setError(null);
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
      setError("Error updating transaction status.");
      toast.error("Error updating transaction.");
    } finally {
      setLoading(false);
    }
  };
  const handleEdit = (id: string) => {
    navigate(`/transaction-form/${id}`);
    setIsInFormMode(true);
    setShowTabs(false);
  };
  const handleSearch = () => {
    setShowSearch(true);
  };
  const clearSearch = () => {
    const currentTab = activeTab;
    setPagination({
      ...pagination,
      [currentTab]: { ...INITIAL_PAGINATION },
    });
    setTransactions([]);
    setSearchQuery("");
    setShowSearch(false);
    fetchTransactions(activeTab, pagination[activeTab]?.currentPage || 1, "");
  };

  const handlePageChange = (tab: TabNames, page: number) => {
    const totalItems = pagination[tab]?.totalItems || 0;
    const limit = pagination[tab]?.limit || 10;
    const totalPages = limit > 0 ? Math.ceil(totalItems / limit) : 0;
    const validPage = Math.min(Math.max(page, 1), totalPages);
    localStorage.setItem(`${tab}_currentPage`, validPage.toString());
    fetchTransactions(tab, page, searchQuery);
    updatePagination(tab, {
      currentPage: page,
      totalItems,
      totalPages,
    });
  };

  const TransactionTab: React.FC<{ status: TabNames; transactions: any[] }> = ({
    status,
    transactions,
  }) => {
    console.log({ status });
    const paginationData = pagination[status];
    const { currentPage, totalItems, totalPages, limit } = paginationData;

    return (
      <>
        {loading ? (
          <div className="text-center mx-auto p-4">Loading transactions...</div>
        ) : error ? (
          <div className="text-center mx-auto p-4 text-red-500">{error}</div>
        ) : transactions.length > 0 ? (
          <TransactionList
            status={status}
            transactions={transactions}
            currentPage={currentPage}
            limit={limit}
            totalItems={totalItems}
            onPageChange={(page) => handlePageChange(status, page)}
            onEdit={handleEdit}
            showPagination={totalItems > limit}
            loading={loading}
            error={error}
            onHandleLater={handleLater}
          />
        ) : (
          <div className="text-center mx-auto p-4">No transactions found</div>
        )}
      </>
    );
  };

  return (
    <div>
      <Navbar
        onSearch={() => {
          const isFormPage =
            location.pathname.startsWith("/transaction-form") ||
            location.pathname.startsWith("/bulkInsert");

          if (!isFormPage) {
            setShowSearch(true);
          }
        }}
      />

      <ToastContainer />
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
        <div className="container nav nav-tabs  d-flex gap-2 text-end align-items-center justify-content-between flex-wrap ">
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
              key={activeTab}
            />
          }
        />
        <Route path="/" element={<Navigate to="/all" />} />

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
              transactionId={undefined}
              onTransactionUpdated={() => {
                if (activeTab) {
                  fetchTransactions(
                    activeTab,
                    pagination[activeTab]?.currentPage || 1
                  );
                }
              }}
              onHandleLater={handleLater}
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
              transactionId={id}
              onTransactionUpdated={() => {
                if (activeTab) {
                  fetchTransactions(
                    activeTab,
                    pagination[activeTab]?.currentPage || 1
                  );
                }
              }}
              onHandleLater={handleLater}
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
    </div>
  );
};

export default App;
