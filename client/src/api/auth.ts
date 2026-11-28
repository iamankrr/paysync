import type { LoginPayload, LoginResponse, RegisterPayload, User } from "../types/auth";
import { api } from "./client";

export async function registerRequest(payload: RegisterPayload): Promise<User> {
  const res = await api.post<{ data: { user: User } }>("/auth/register", payload);
  return res.data.data.user;
}

// With two-factor ON the server answers with a short-lived challenge instead of a token
export async function loginRequest(payload: LoginPayload): Promise<LoginResponse> {
  const res = await api.post<{ data: LoginResponse }>("/auth/login", payload);
  return res.data.data;
}

export async function twoFactorLoginRequest(challengeToken: string, code: string): Promise<{ token: string; user: User }> {
  const res = await api.post<{ data: { token: string; user: User } }>("/auth/2fa/login", { challengeToken, code });
  return res.data.data;
}

export async function meRequest(): Promise<User> {
  const res = await api.get<{ data: { user: User } }>("/auth/me");
  return res.data.data.user;
}
