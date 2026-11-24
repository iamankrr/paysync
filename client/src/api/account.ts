import { api, TOKEN_KEY } from "./client";
import type { User } from "../types/auth";

export async function updateProfileRequest(payload: { name: string; phone: string }): Promise<User> {
  const res = await api.patch<{ data: { user: User } }>("/auth/profile", payload);
  return res.data.data.user;
}

// Password change / sign-out-everywhere naya token deta hai: abhi wala session chalta rahe, baaki sab device logout
export async function changePasswordRequest(payload: { currentPassword: string; newPassword: string }): Promise<void> {
  const res = await api.post<{ data: { token: string } }>("/auth/change-password", payload);
  localStorage.setItem(TOKEN_KEY, res.data.data.token);
}

export async function logoutAllRequest(): Promise<void> {
  const res = await api.post<{ data: { token: string } }>("/auth/logout-all");
  localStorage.setItem(TOKEN_KEY, res.data.data.token);
}

export async function forgotPasswordRequest(email: string): Promise<{ message: string; devResetLink?: string }> {
  const res = await api.post<{ message: string; data: { devResetLink?: string } }>("/auth/forgot-password", { email });
  return { message: res.data.message, devResetLink: res.data.data?.devResetLink };
}

export async function resetPasswordRequest(payload: { token: string; newPassword: string }): Promise<void> {
  await api.post("/auth/reset-password", payload);
}
