export type Role = "USER" | "MERCHANT" | "ADMIN";

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  status: "ACTIVE" | "SUSPENDED";
  createdAt: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  phone?: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

/** Result of the password step of login */
export type LoginOutcome = { twoFactorRequired: false } | { twoFactorRequired: true; challengeToken: string };

/** What the server answers to POST /auth/login */
export type LoginResponse =
  | { token: string; user: User; twoFactorRequired?: false }
  | { twoFactorRequired: true; challengeToken: string };
