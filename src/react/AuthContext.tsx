import React, {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  ReactNode,
} from "react";
import {
  getUser,
  ensureAuthenticated,
  logout as sdkLogout,
} from "../client/session.js";
import type { AuthUser } from "../types.js";

export interface AuthContextType {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: Error | null;
  refreshSession: () => Promise<void>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(
  undefined,
);

export interface AuthSphereProviderProps {
  children: ReactNode;
}

export const AuthSphereProvider: React.FC<AuthSphereProviderProps> = ({
  children,
}) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);

  const refreshSession = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const isValid = await ensureAuthenticated();
      setIsAuthenticated(isValid);
      setUser(isValid ? getUser() : null);
    } catch (err) {
      setError(
        err instanceof Error ? err : new Error("Failed to verify session"),
      );
      setIsAuthenticated(false);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await sdkLogout();
    } finally {
      setIsAuthenticated(false);
      setUser(null);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated,
      isLoading,
      error,
      refreshSession,
      logout,
    }),
    [user, isAuthenticated, isLoading, error, refreshSession, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
