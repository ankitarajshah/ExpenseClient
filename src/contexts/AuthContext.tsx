import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";
import {
  loginRequest,
  registerRequest,
  logoutRequest,
  refreshRequest,
  setAccessToken,
  registerAuthFailureHandler,
  waitForPendingRefresh,
} from "../services/api";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  isEmailVerified: boolean;
}

interface AuthContextType {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  login: (email: string, password: string, rememberMe?: boolean) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  // Starts true so routes can wait for the initial silent-refresh attempt
  // to resolve before deciding whether to redirect to /login — otherwise a
  // page reload would flash the login screen for a split second even for
  // an already-authenticated user.
  const [isInitializing, setIsInitializing] = useState(true);
  const hasAttemptedRestore = useRef(false);

  const logout = useCallback(async () => {
    // If a refresh is currently rotating the session's cookie (e.g. some
    // other in-flight request just 401'd and triggered the interceptor's
    // refresh-and-retry), wait for it to settle first. Otherwise the
    // rotation can land in the browser *after* logout has already revoked
    // the pre-rotation token, leaving a live, unrevoked session behind.
    await waitForPendingRefresh().catch(() => {});
    try {
      await logoutRequest();
    } catch {
      // Already logged out server-side, or a network hiccup — clear local
      // state regardless, since the goal is just "the user is signed out."
    }
    setAccessToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    registerAuthFailureHandler(() => {
      setAccessToken(null);
      setUser(null);
    });
  }, []);

  useEffect(() => {
    // The refreshToken cookie (if any) persists across page reloads —
    // calling /refresh on mount silently restores the session using it,
    // without the user needing to log in again every time they reload.
    //
    // Guarded against React 18 StrictMode's dev-only double-invocation of
    // effects: refresh tokens rotate on every use (one-time-use, same as
    // the email-verification token), so two near-simultaneous calls here
    // race — whichever request reaches the server second finds the first
    // request's token already rotated away and gets treated as token
    // *reuse* (a compromise signal), which nulls out the session the first
    // call just successfully restored. Without this guard, a logged-in
    // user reloading the page could randomly get silently logged out.
    if (hasAttemptedRestore.current) return;
    hasAttemptedRestore.current = true;

    const restoreSession = async () => {
      try {
        const data = await refreshRequest();
        setAccessToken(data.accessToken);
        setUser(data.user);
      } catch {
        setAccessToken(null);
        setUser(null);
      } finally {
        setIsInitializing(false);
      }
    };
    restoreSession();
  }, []);

  const login = async (email: string, password: string, rememberMe?: boolean) => {
    const data = await loginRequest({ email, password, rememberMe });
    setAccessToken(data.accessToken);
    setUser(data.user);
  };

  const register = async (name: string, email: string, password: string) => {
    // Deliberately no auto-login — the backend doesn't issue tokens on
    // register, only on login, since the account needs email verification
    // first.
    await registerRequest({ name, email, password });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isInitializing,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
