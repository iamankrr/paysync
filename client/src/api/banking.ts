import type { AddBankPayload, BankAccount, WithdrawPayload, WithdrawResult } from "../types/banking";
import { api } from "./client";

export async function listBanksRequest(): Promise<BankAccount[]> {
  const res = await api.get<{ data: { accounts: BankAccount[] } }>("/banking/accounts");
  return res.data.data.accounts;
}

export async function addBankRequest(payload: AddBankPayload): Promise<BankAccount> {
  const res = await api.post<{ data: { account: BankAccount } }>("/banking/accounts", payload);
  return res.data.data.account;
}

export async function removeBankRequest(id: string): Promise<void> {
  await api.delete(`/banking/accounts/${id}`);
}

export async function withdrawRequest(payload: WithdrawPayload, idempotencyKey: string): Promise<WithdrawResult> {
  const res = await api.post<{ data: WithdrawResult }>("/banking/withdraw", payload, {
    headers: { "Idempotency-Key": idempotencyKey },
  });
  return res.data.data;
}

export async function setDefaultBankRequest(id: string): Promise<BankAccount> {
  const res = await api.patch<{ data: { account: BankAccount } }>(`/banking/accounts/${id}/default`);
  return res.data.data.account;
}
