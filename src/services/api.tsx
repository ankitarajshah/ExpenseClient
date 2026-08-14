import axios from "axios";
import type { AuthUser } from "../contexts/AuthContext";

// Was copy-pasted verbatim into 5 different pages (BudgetList, GoalList,
// GoalDetailDialog, admin/AdminUsersTab, admin/AdminSettingsTab) — a fix to
// how this handles an error had to be applied by hand in all 5 places, and
// the copies could silently drift apart over time.
export const extractErrorMessage = (error: unknown, fallback: string): string => {
  if (axios.isAxiosError(error) && error.response) {
    return error.response.data?.message || fallback;
  }
  return fallback;
};

// Shared API base URL, derived from the environment with a sane local fallback.
// Every network call in the app should build its URL from this constant
// (or from API_TRANSACTIONS_URL below) instead of hardcoding the host.
export const API_BASE_URL =
  process.env.REACT_APP_API_URL || "http://localhost:8000/api";

export const API_TRANSACTIONS_URL = `${API_BASE_URL}/transactions`;
export const API_CATEGORIES_URL = `${API_BASE_URL}/categories`;
export const API_ACCOUNTS_URL = `${API_BASE_URL}/accounts`;
export const API_PERSONS_URL = `${API_BASE_URL}/persons`;
export const API_TAGS_URL = `${API_BASE_URL}/tags`;
export const API_AUTH_URL = `${API_BASE_URL}/auth`;
export const API_BUDGETS_URL = `${API_BASE_URL}/budgets`;
export const API_GOALS_URL = `${API_BASE_URL}/goals`;
export const API_ADMIN_URL = `${API_BASE_URL}/admin`;
export const API_PLAID_URL = `${API_BASE_URL}/plaid`;

// The refresh token lives in an httpOnly cookie the browser manages on its
// own — this just makes sure axios actually sends/accepts it cross-origin.
axios.defaults.withCredentials = true;

// The access token is kept in memory only (never localStorage — that would
// be readable by any injected script, defeating the point of httpOnly
// refresh cookies). AuthContext is the only thing that calls setAccessToken;
// everything else (interceptors below) just reads the current value.
let accessToken: string | null = null;
export const setAccessToken = (token: string | null) => {
  accessToken = token;
};
export const getAccessToken = () => accessToken;

// AuthContext registers a handler here so the interceptor can trigger a
// real logout (clearing user state, redirecting to /login) when a refresh
// attempt fails — the interceptor itself has no business knowing about
// React state.
let onAuthFailure: (() => void) | null = null;
export const registerAuthFailureHandler = (handler: () => void) => {
  onAuthFailure = handler;
};

// The auth-flow endpoints themselves (register/login/refresh/etc.) should
// never trigger a refresh-and-retry on 401/expired-token — that's their
// normal failure mode, not a "your session expired mid-request" situation.
// This must be an explicit allowlist, NOT a blanket `/auth/` substring
// check: `/auth/me` and `/auth/sessions*` are ordinary authenticated
// resources behind the same Bearer-auth middleware as everything else, and
// a substring match would wrongly skip refresh-and-retry for those too.
const AUTH_FLOW_PATHS = [
  "/auth/refresh",
  "/auth/login",
  "/auth/register",
  "/auth/logout",
  "/auth/forgot-password",
  "/auth/reset-password",
  "/auth/verify-email",
];
const isAuthFlowRoute = (url?: string) =>
  !!url && AUTH_FLOW_PATHS.some((path) => url.includes(path));

axios.interceptors.request.use((config) => {
  if (accessToken && !config.url?.includes("/auth/refresh")) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

// Concurrent requests that all 401 at once (e.g. a page firing several
// fetches on load with an expired token) must trigger exactly ONE refresh
// call, not one per request — the rest queue and replay once it resolves.
let isRefreshing = false;
let pendingRequests: Array<(token: string | null) => void> = [];

// Every place that needs a fresh session (the 401 interceptor below, and
// AuthContext's silent restore-on-mount) funnels through this single
// in-flight promise instead of firing its own `axios.post`. Two benefits:
// concurrent callers dedupe onto one actual network request, and
// `waitForPendingRefresh` below lets `logout()` find out whether a refresh
// is currently rotating the cookie it's about to revoke.
let refreshPromise: Promise<{ accessToken: string; user: AuthUser }> | null = null;
const performRefresh = () => {
  if (!refreshPromise) {
    refreshPromise = axios
      .post(`${API_AUTH_URL}/refresh`)
      .then((res) => res.data)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
};

// Awaited by logout() before it revokes the refresh cookie. Without this, a
// refresh that's already in flight when the user clicks "log out" can
// rotate the cookie to a brand-new value *after* logout has already
// revoked the pre-rotation one — leaving a live, unrevoked session the UI
// has no idea exists. Waiting first guarantees logout always targets
// whatever cookie value is current by the time it actually runs.
export const waitForPendingRefresh = (): Promise<unknown> =>
  refreshPromise ?? Promise.resolve();

axios.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status !== 401 ||
      isAuthFlowRoute(originalRequest?.url) ||
      originalRequest._retry
    ) {
      return Promise.reject(error);
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        pendingRequests.push((newToken) => {
          if (!newToken) {
            reject(error);
            return;
          }
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          resolve(axios(originalRequest));
        });
      });
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      const data = await performRefresh();
      setAccessToken(data.accessToken);
      pendingRequests.forEach((cb) => cb(data.accessToken));
      pendingRequests = [];
      originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;
      return axios(originalRequest);
    } catch (refreshError) {
      pendingRequests.forEach((cb) => cb(null));
      pendingRequests = [];
      setAccessToken(null);
      onAuthFailure?.();
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);

export const registerRequest = async (data: {
  name: string;
  email: string;
  password: string;
}) => {
  const response = await axios.post(`${API_AUTH_URL}/register`, data);
  return response.data;
};

export const loginRequest = async (data: {
  email: string;
  password: string;
  rememberMe?: boolean;
}) => {
  const response = await axios.post(`${API_AUTH_URL}/login`, data);
  return response.data;
};

export const logoutRequest = async () => {
  const response = await axios.post(`${API_AUTH_URL}/logout`);
  return response.data;
};

export const refreshRequest = async () => {
  return performRefresh();
};

export const verifyEmailRequest = async (token: string) => {
  const response = await axios.get(`${API_AUTH_URL}/verify-email/${token}`);
  return response.data;
};

export const forgotPasswordRequest = async (email: string) => {
  const response = await axios.post(`${API_AUTH_URL}/forgot-password`, { email });
  return response.data;
};

export const resetPasswordRequest = async (token: string, password: string) => {
  const response = await axios.post(`${API_AUTH_URL}/reset-password/${token}`, {
    password,
  });
  return response.data;
};

export const getMeRequest = async () => {
  const response = await axios.get(`${API_AUTH_URL}/me`);
  return response.data;
};

export const getSessionsRequest = async () => {
  const response = await axios.get(`${API_AUTH_URL}/sessions`);
  return response.data;
};

export const revokeSessionRequest = async (sessionId: string) => {
  const response = await axios.delete(`${API_AUTH_URL}/sessions/${sessionId}`);
  return response.data;
};

// The raw Axios error object (what every catch block below used to log
// directly) includes the outgoing request's config, headers included — so
// `console.error("...", error)` was printing the live Authorization bearer
// token to the browser console on every failed request. This logs enough to
// debug the failure without that.
export const logApiError = (context: string, error: unknown) => {
  if (axios.isAxiosError(error)) {
    console.error(context, {
      status: error.response?.status,
      message: error.response?.data?.message ?? error.message,
    });
    return;
  }
  console.error(context, error instanceof Error ? error.message : error);
};

export const fetchCategories = async (parentId?: string) => {
  try {
    const response = await axios.get(`${API_BASE_URL}/categories/fetch`, {
      params: { parentId },
    });
    return response.data;
  } catch (error) {
    logApiError("Error fetching categories:", error);
    throw error;
  }
};

export const createCategory = async (categoryData: {
  name: string;
  parentId?: string | null;
}) => {
  try {
    const response = await axios.post(
      `${API_BASE_URL}/categories`,
      categoryData
    );
    return response.data;
  } catch (error) {
    logApiError("Error creating category:", error);
    throw error;
  }
};

export const updateCategory = async (
  categoryId: string,
  categoryData: { name: string }
) => {
  try {
    const response = await axios.put(
      `${API_BASE_URL}/categories/${categoryId}`,
      categoryData
    );
    return response.data;
  } catch (error) {
    logApiError("Error updating category:", error);
    throw error;
  }
};

export const updateTransaction = async (
  transactionId: string,
  updateData: Partial<{
    title: string;
    amount: number | null;
    date: string;
    categoryId: string | null;
    personId: string | null;
    transactionType: string | null;
    accountId: string | null;
    status: "completed" | "pending" | "later";
    tags: Array<{ value?: string; id?: string; label?: string }>;
  }>
) => {
  try {
    const response = await axios.put(
      `${API_TRANSACTIONS_URL}/${transactionId}`,
      updateData
    );
    return response.data;
  } catch (error) {
    logApiError("Error updating transaction:", error);
    throw error;
  }
};

export const fetchTransaction = async (transactionId: string) => {
  try {
    const response = await axios.get(
      `${API_TRANSACTIONS_URL}/${transactionId}`
    );

    return response.data;
  } catch (error) {
    logApiError("Error fetching transaction:", error);
    throw error;
  }
};
export const createPerson = async (name: string) => {
  const response = await axios.post(`${API_BASE_URL}/persons`, { name });
  return response.data;
};

export const getPersons = async () => {
  const response = await axios.get(`${API_BASE_URL}/persons`);
  return response.data;
};

export const createNewAccount = async (name: string, accNumber: string) => {
  try {
    const response = await axios.post(`${API_BASE_URL}/accounts`, {
      name,
      accNumber,
    });

    return response.data;
  } catch (error) {
    logApiError("Error creating account:", error);
    throw new Error("Failed to create account");
  }
};

export const fetchAccounts = async () => {
  try {
    const response = await axios.get(API_ACCOUNTS_URL);
    return response.data;
  } catch (error) {
    logApiError("Error fetching accounts:", error);
    throw error;
  }
};

export const createAccount = async (accountData: {
  name: string;
  accountType: "cash" | "bank" | "credit_card";
  accNumber?: string | null;
  openingBalance?: number;
  creditLimit?: number | null;
  paymentDueDay?: number | null;
}) => {
  try {
    const response = await axios.post(API_ACCOUNTS_URL, accountData);
    return response.data;
  } catch (error) {
    logApiError("Error creating account:", error);
    throw error;
  }
};

export const updateAccount = async (
  accountId: string,
  accountData: Partial<{
    name: string;
    accountType: "cash" | "bank" | "credit_card";
    accNumber: string | null;
    openingBalance: number;
    creditLimit: number | null;
    paymentDueDay: number | null;
  }>
) => {
  try {
    const response = await axios.patch(`${API_ACCOUNTS_URL}/${accountId}`, accountData);
    return response.data;
  } catch (error) {
    logApiError("Error updating account:", error);
    throw error;
  }
};

export const deleteAccount = async (accountId: string) => {
  try {
    const response = await axios.delete(`${API_ACCOUNTS_URL}/${accountId}`);
    return response.data;
  } catch (error) {
    logApiError("Error deleting account:", error);
    throw error;
  }
};

export const fetchBudgets = async () => {
  try {
    const response = await axios.get(API_BUDGETS_URL);
    return response.data.budgets;
  } catch (error) {
    logApiError("Error fetching budgets:", error);
    throw error;
  }
};

export const createBudget = async (budgetData: {
  name: string;
  amount: number;
  period: "weekly" | "monthly" | "yearly";
  categoryId?: string | null;
}) => {
  try {
    const response = await axios.post(API_BUDGETS_URL, budgetData);
    return response.data.budget;
  } catch (error) {
    logApiError("Error creating budget:", error);
    throw error;
  }
};

export const updateBudget = async (
  budgetId: string,
  budgetData: Partial<{
    name: string;
    amount: number;
    period: "weekly" | "monthly" | "yearly";
    categoryId: string | null;
    isActive: boolean;
  }>
) => {
  try {
    const response = await axios.patch(`${API_BUDGETS_URL}/${budgetId}`, budgetData);
    return response.data.budget;
  } catch (error) {
    logApiError("Error updating budget:", error);
    throw error;
  }
};

export const deleteBudget = async (budgetId: string) => {
  try {
    const response = await axios.delete(`${API_BUDGETS_URL}/${budgetId}`);
    return response.data;
  } catch (error) {
    logApiError("Error deleting budget:", error);
    throw error;
  }
};

export const fetchGoals = async () => {
  try {
    const response = await axios.get(API_GOALS_URL);
    return response.data.goals;
  } catch (error) {
    logApiError("Error fetching goals:", error);
    throw error;
  }
};

export const fetchGoal = async (goalId: string) => {
  try {
    const response = await axios.get(`${API_GOALS_URL}/${goalId}`);
    return response.data.goal;
  } catch (error) {
    logApiError("Error fetching goal:", error);
    throw error;
  }
};

export const createGoal = async (goalData: {
  name: string;
  targetAmount: number;
  targetDate?: string | null;
}) => {
  try {
    const response = await axios.post(API_GOALS_URL, goalData);
    return response.data.goal;
  } catch (error) {
    logApiError("Error creating goal:", error);
    throw error;
  }
};

export const updateGoal = async (
  goalId: string,
  goalData: Partial<{
    name: string;
    targetAmount: number;
    targetDate: string | null;
    isActive: boolean;
  }>
) => {
  try {
    const response = await axios.patch(`${API_GOALS_URL}/${goalId}`, goalData);
    return response.data.goal;
  } catch (error) {
    logApiError("Error updating goal:", error);
    throw error;
  }
};

export const deleteGoal = async (goalId: string) => {
  try {
    const response = await axios.delete(`${API_GOALS_URL}/${goalId}`);
    return response.data;
  } catch (error) {
    logApiError("Error deleting goal:", error);
    throw error;
  }
};

export const addContribution = async (
  goalId: string,
  contributionData: { amount: number; date?: string; note?: string | null }
) => {
  try {
    const response = await axios.post(
      `${API_GOALS_URL}/${goalId}/contributions`,
      contributionData
    );
    return response.data.contribution;
  } catch (error) {
    logApiError("Error adding contribution:", error);
    throw error;
  }
};

export const deleteContribution = async (goalId: string, contributionId: string) => {
  try {
    const response = await axios.delete(
      `${API_GOALS_URL}/${goalId}/contributions/${contributionId}`
    );
    return response.data;
  } catch (error) {
    logApiError("Error deleting contribution:", error);
    throw error;
  }
};

export const fetchAdminUsers = async (params: { page?: number; limit?: number } = {}) => {
  try {
    const response = await axios.get(`${API_ADMIN_URL}/users`, { params });
    return response.data;
  } catch (error) {
    logApiError("Error fetching admin users:", error);
    throw error;
  }
};

export const getAdminUser = async (userId: string) => {
  try {
    const response = await axios.get(`${API_ADMIN_URL}/users/${userId}`);
    return response.data;
  } catch (error) {
    logApiError("Error fetching admin user:", error);
    throw error;
  }
};

export const changeUserRole = async (userId: string, role: "user" | "admin") => {
  try {
    const response = await axios.patch(`${API_ADMIN_URL}/users/${userId}/role`, { role });
    return response.data.user;
  } catch (error) {
    logApiError("Error changing user role:", error);
    throw error;
  }
};

export const setUserActive = async (userId: string, isActive: boolean) => {
  try {
    const response = await axios.patch(`${API_ADMIN_URL}/users/${userId}/status`, {
      isActive,
    });
    return response.data.user;
  } catch (error) {
    logApiError("Error setting user active status:", error);
    throw error;
  }
};

export const revokeUserSessions = async (userId: string) => {
  try {
    const response = await axios.post(`${API_ADMIN_URL}/users/${userId}/revoke-sessions`);
    return response.data;
  } catch (error) {
    logApiError("Error revoking user sessions:", error);
    throw error;
  }
};

export const fetchSettings = async () => {
  try {
    const response = await axios.get(`${API_ADMIN_URL}/settings`);
    return response.data.settings;
  } catch (error) {
    logApiError("Error fetching settings:", error);
    throw error;
  }
};

export const updateSetting = async (key: string, value: boolean | number | string) => {
  try {
    const response = await axios.patch(`${API_ADMIN_URL}/settings/${key}`, { value });
    return response.data.setting;
  } catch (error) {
    logApiError("Error updating setting:", error);
    throw error;
  }
};

export const fetchAuditLogs = async (
  params: {
    page?: number;
    limit?: number;
    actorUserId?: string;
    action?: string;
    targetType?: string;
  } = {}
) => {
  try {
    const response = await axios.get(`${API_ADMIN_URL}/audit-logs`, { params });
    return response.data;
  } catch (error) {
    logApiError("Error fetching audit logs:", error);
    throw error;
  }
};

export const createPlaidLinkToken = async () => {
  try {
    const response = await axios.post(`${API_PLAID_URL}/link-token`);
    return response.data.linkToken;
  } catch (error) {
    logApiError("Error creating Plaid link token:", error);
    throw error;
  }
};

export const exchangePlaidPublicToken = async (publicToken: string) => {
  try {
    const response = await axios.post(`${API_PLAID_URL}/exchange-token`, { publicToken });
    return response.data.item;
  } catch (error) {
    logApiError("Error exchanging Plaid public token:", error);
    throw error;
  }
};

export const fetchPlaidItems = async () => {
  try {
    const response = await axios.get(`${API_PLAID_URL}/items`);
    return response.data;
  } catch (error) {
    logApiError("Error fetching Plaid items:", error);
    throw error;
  }
};

export const syncPlaidTransactions = async (itemId: string) => {
  try {
    const response = await axios.post(`${API_PLAID_URL}/items/${itemId}/sync`);
    return response.data;
  } catch (error) {
    logApiError("Error syncing Plaid transactions:", error);
    throw error;
  }
};

export const removePlaidItem = async (itemId: string) => {
  try {
    const response = await axios.delete(`${API_PLAID_URL}/items/${itemId}`);
    return response.data;
  } catch (error) {
    logApiError("Error removing Plaid item:", error);
    throw error;
  }
};
