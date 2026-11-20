export type SplitType = "EQUAL" | "EXACT" | "PERCENT";

export interface GroupSummary {
  id: string;
  name: string;
  createdById: string;
  createdAt: string;
  memberCount: number;
}

export interface GroupMemberInfo {
  userId: string;
  name: string;
  email: string;
}

export interface PersonRef {
  userId: string;
  name: string;
}

export interface BalanceRow {
  userId: string;
  name: string;
  net: string;
}

export interface SettlementSuggestion {
  from: PersonRef;
  to: PersonRef;
  amount: string;
}

export interface GroupDetailData {
  group: { id: string; name: string; createdById: string; createdAt: string };
  members: GroupMemberInfo[];
  balances: BalanceRow[];
  suggestions: SettlementSuggestion[];
  myBalance: string;
}

export interface ExpenseShare {
  userId: string;
  name: string;
  amount: string;
}

export interface GroupExpenseItem {
  id: string;
  description: string;
  totalAmount: string;
  splitType: SplitType;
  date: string;
  createdAt: string;
  createdById: string;
  payers: ExpenseShare[];
  splits: ExpenseShare[];
}

export interface SettlementItem {
  id: string;
  amount: string;
  note: string | null;
  createdAt: string;
  from: { id: string; name: string };
  to: { id: string; name: string };
}

interface GroupExpenseBase {
  description: string;
  amount: number;
  paidBy?: { userId: string; amount: number }[];
}

export type CreateGroupExpensePayload =
  | (GroupExpenseBase & { splitType: "EQUAL"; participants: string[] })
  | (GroupExpenseBase & { splitType: "EXACT"; splits: { userId: string; amount: number }[] })
  | (GroupExpenseBase & { splitType: "PERCENT"; splits: { userId: string; percent: number }[] });

export interface CreateSettlementPayload {
  fromUserId: string;
  toUserId: string;
  amount: number;
  note?: string;
}
