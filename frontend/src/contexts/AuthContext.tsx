import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type PropsWithChildren,
} from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  getCurrentUser,
  loginRequest,
  logoutRequest,
} from "../services/auth.service";
import type { AuthenticatedUser, LoginCredentials } from "../validators/auth.schema";

type AuthContextValue = {
  user: AuthenticatedUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isLoggingIn: boolean;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const currentUserQueryKey = ["auth", "me"] as const;

export function AuthProvider({ children }: PropsWithChildren): JSX.Element {
  const queryClient = useQueryClient();

  const currentUserQuery = useQuery({
    queryKey: currentUserQueryKey,
    queryFn: getCurrentUser,
    retry: false,
  });

  const {
    mutateAsync: loginAsync,
    isPending: isLoggingIn,
  } = useMutation({
    mutationFn: loginRequest,
    onSuccess(user) {
      queryClient.setQueryData(currentUserQueryKey, user);
    },
  });

  const { mutateAsync: logoutAsync } = useMutation({
    mutationFn: logoutRequest,
    onSettled() {
      queryClient.setQueryData(currentUserQueryKey, null);
      queryClient.removeQueries({ queryKey: currentUserQueryKey });
    },
  });

  const login = useCallback(
    async (credentials: LoginCredentials) => {
      await loginAsync(credentials);
    },
    [loginAsync],
  );

  const logout = useCallback(async () => {
    await logoutAsync();
  }, [logoutAsync]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: currentUserQuery.data ?? null,
      isAuthenticated: Boolean(currentUserQuery.data),
      isLoading: currentUserQuery.isLoading,
      isLoggingIn,
      login,
      logout,
    }),
    [currentUserQuery.data, currentUserQuery.isLoading, isLoggingIn, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth deve ser usado dentro de AuthProvider.");
  }

  return context;
}
