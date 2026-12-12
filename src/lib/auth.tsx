import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import {
  getToken, setToken, clearToken, getMe, login as apiLogin, logout as apiLogout,
  changeUsername as apiChangeUsername, changePassword as apiChangePassword,
  type Account,
} from "@/lib/keyManager";

type Ctx = {
  user: Account | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
  acceptOAuthToken: (token: string) => Promise<void>;
  changeUsername: (username: string) => Promise<{ ok: boolean; error?: string }>;
  changePassword: (oldPassword: string, newPassword: string) => Promise<{ ok: boolean; error?: string }>;
};

const AuthContext = createContext<Ctx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Account | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshMe = async () => {
    if (!getToken()) {
      setUser(null);
      setLoading(false);
      return;
    }
    const res = await getMe();
    if (res.ok && res.user) {
      setUser(res.user);
    } else {
      clearToken();
      setUser(null);
    }
    setLoading(false);
  };

  useEffect(() => {
    void refreshMe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = async (username: string, password: string) => {
    const res = await apiLogin(username, password);
    if (res.ok && res.user) {
      setUser(res.user);
      return { ok: true };
    }
    return { ok: false, error: res.error || "Invalid username or password" };
  };

  const logout = async () => {
    await apiLogout();
    setUser(null);
  };

  const acceptOAuthToken = async (token: string) => {
    setToken(token);
    await refreshMe();
  };

  const changeUsername = async (username: string) => {
    const res = await apiChangeUsername(username);
    if (res.ok) await refreshMe();
    return { ok: res.ok, error: res.error };
  };

  const changePassword = async (oldPassword: string, newPassword: string) => {
    return await apiChangePassword(oldPassword, newPassword);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshMe, acceptOAuthToken, changeUsername, changePassword }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): Ctx {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
