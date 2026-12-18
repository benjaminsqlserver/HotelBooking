"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, getTokens, setTokens, type User } from "./api";

type AuthState = {
  user: User | null;
  ready: boolean;
  login: (username: string, password: string) => Promise<User>;
  register: (data: { username: string; email: string; password: string; first_name: string; last_name: string }) => Promise<User>;
  logout: () => void;
};
const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const load = getTokens() ? api<User>("/auth/me/").then(setUser).catch(() => setTokens(null)) : Promise.resolve();
    load.finally(() => setReady(true));
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    const t = await api<{ access: string; refresh: string }>("/auth/login/", { method: "POST", body: { username, password }, auth: false });
    setTokens(t);
    const me = await api<User>("/auth/me/");
    setUser(me);
    return me;
  }, []);

  const register = useCallback<AuthState["register"]>(async (data) => {
    await api("/auth/register/", { method: "POST", body: data, auth: false });
    return login(data.username, data.password);
  }, [login]);

  const logout = useCallback(() => { setTokens(null); setUser(null); }, []);

  return <Ctx.Provider value={{ user, ready, login, register, logout }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAuth must be used inside AuthProvider");
  return c;
}
