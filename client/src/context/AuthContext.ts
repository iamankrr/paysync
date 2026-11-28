import { createContext } from "react";
import type { LoginOutcome, LoginPayload, RegisterPayload, User } from "../types/auth";

export interface AuthContextValue {
  user: User | null;
  loading: boolean;
  /** Resolves with twoFactorRequired=true when the account needs a 6-digit code as the second step */
  login: (payload: LoginPayload) => Promise<LoginOutcome>;
  completeTwoFactorLogin: (challengeToken: string, code: string) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
