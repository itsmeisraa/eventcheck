import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { getStoredToken, setStoredToken } from "../services/apiClient";
import * as authApi from "../services/authApi";
import type { User } from "../types/api";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string, remember?: boolean) => Promise<User>;
  register: (
    fullName: string,
    email: string,
    password: string,
    options?: { is_estin?: boolean; institution?: string },
  ) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    authApi
      .fetchMe()
      .then((me) => {
        if (!cancelled) setUser(me);
      })
      .catch((err) => {
        if (
          !cancelled &&
          err &&
          typeof err === "object" &&
          "status" in err &&
          (err as { status: number }).status === 401
        ) {
          setStoredToken(null);
          setUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email: string, password: string, remember = true) => {
    const res = await authApi.login(email, password);
    setStoredToken(res.access_token, remember);
    setUser(res.user);
    return res.user;
  }, []);

  const register = useCallback(
    async (
      fullName: string,
      email: string,
      password: string,
      options?: { is_estin?: boolean; institution?: string },
    ) => {
      const res = await authApi.register(fullName, email, password, options);
      setStoredToken(res.access_token, true);
      setUser(res.user);
      return res.user;
    },
    [],
  );

  const logout = useCallback(() => {
    setStoredToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
