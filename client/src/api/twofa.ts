import { api } from "./client";

export interface TwoFactorStatus {
  enabled: boolean;
  backupCodesLeft: number;
}

export interface TwoFactorSetup {
  secret: string;
  otpauthUri: string;
}

export async function twoFactorStatusRequest(): Promise<TwoFactorStatus> {
  const res = await api.get<{ data: TwoFactorStatus }>("/auth/2fa/status");
  return res.data.data;
}

export async function twoFactorSetupRequest(password: string): Promise<TwoFactorSetup> {
  const res = await api.post<{ data: TwoFactorSetup }>("/auth/2fa/setup", { password });
  return res.data.data;
}

/** Returns the backup codes. The server shows them only this once. */
export async function twoFactorEnableRequest(code: string): Promise<string[]> {
  const res = await api.post<{ data: { backupCodes: string[] } }>("/auth/2fa/enable", { code });
  return res.data.data.backupCodes;
}

export async function twoFactorDisableRequest(password: string, code: string): Promise<void> {
  await api.post("/auth/2fa/disable", { password, code });
}

export async function twoFactorBackupCodesRequest(password: string, code: string): Promise<string[]> {
  const res = await api.post<{ data: { backupCodes: string[] } }>("/auth/2fa/backup-codes", { password, code });
  return res.data.data.backupCodes;
}
