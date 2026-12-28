import { createContext, useContext, useEffect, useState } from "react";
import { api, hasSession, onSessionEnd, refresh, setSession } from "./api";

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(hasSession);
  useEffect(() => {
    onSessionEnd(() => setUser(null));
    if (!hasSession()) return;
    refresh().then(() => api("/auth/me"))
      .then((d) => setUser(d.user ?? d))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);
  const login = (s) => { setSession(s); setUser(s.user); };
  const logout = () => { setSession(null); setUser(null); };
  if (loading) return <p className="p-8">Loading your account…</p>;
  return <Ctx.Provider value={{ user, login, logout, update: (changes) => setUser((u) => ({ ...u, ...changes })) }}>{children}</Ctx.Provider>;
}
