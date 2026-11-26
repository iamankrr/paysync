export interface BankAccount {
  id: string;
  bankName: string;
  holderName: string;
  ifsc: string;
  last4: string;
  isDefault: boolean;
  createdAt: string;
}

export interface AddBankPayload {
  bankName: string;
  holderName: string;
  accountNumber: string;
  ifsc: string;
}

export interface WithdrawPayload {
  amount: number;
  bankAccountId: string;
}

export interface WithdrawResult {
  balance: string;
  account: { bankName: string; last4: string };
  replayed: boolean;
}
