import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { loginRequest, meRequest, registerRequest } from "../api/auth";
import { TOKEN_KEY } from "../api/client";
import type { LoginPayload, RegisterPayload, User } from "../types/auth";
import { AuthContext, type AuthContextValue } from "./AuthContext";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  // Token hai to pehle /me se check karenge, tab tak loading
  const [loading, setLoading] = useState<boolean>(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return;

    let cancelled = false;
    meRequest()
      .then((me) => {
        if (!cancelled) setUser(me);
      })
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Settings page profile badalne ke baad ye event bhejta hai
  useEffect(() => {
    function onUpdated() {
      meRequest()
        .then((me) => setUser(me))
        .catch(() => {});
    }
    window.addEventListener("paysync:user-updated", onUpdated);
    return () => window.removeEventListener("paysync:user-updated", onUpdated);
  }, []);

  const login = useCallback(async (payload: LoginPayload) => {
    const { token, user: loggedInUser } = await loginRequest(payload);
    localStorage.setItem(TOKEN_KEY, token);
    setUser(loggedInUser);
  }, []);

  const register = useCallback(
    async (payload: RegisterPayload) => {
      await registerRequest(payload);
      await login({ email: payload.email, password: payload.password });
    },
    [login],
  );

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, loading, login, register, logout }),
    [user, loading, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}