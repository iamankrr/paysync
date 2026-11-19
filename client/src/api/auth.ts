import type { LoginPayload, RegisterPayload, User } from "../types/auth";
import { api } from "./client";

export async function registerRequest(payload: RegisterPayload): Promise<User> {
  const res = await api.post<{ data: { user: User } }>("/auth/register", payload);
  return res.data.data.user;
}

export async function loginRequest(payload: LoginPayload): Promise<{ token: string; user: User }> {
  const res = await api.post<{ data: { token: string; user: User } }>("/auth/login", payload);
  return res.data.data;
}

export async function meRequest(): Promise<User> {
  const res = await api.get<{ data: { user: User } }>("/auth/me");
  return res.data.data.user;
}