import type {
  CreateGroupExpensePayload,
  CreateSettlementPayload,
  GroupDetailData,
  GroupExpenseItem,
  GroupSummary,
  SettlementItem,
} from "../types/group";
import { api } from "./client";

export async function createGroupRequest(name: string): Promise<{ id: string; name: string }> {
  const res = await api.post<{ data: { group: { id: string; name: string } } }>("/groups", { name });
  return res.data.data.group;
}

export async function listGroupsRequest(): Promise<GroupSummary[]> {
  const res = await api.get<{ data: { groups: GroupSummary[] } }>("/groups");
  return res.data.data.groups;
}

export async function getGroupRequest(id: string): Promise<GroupDetailData> {
  const res = await api.get<{ data: GroupDetailData }>(`/groups/${id}`);
  return res.data.data;
}

export async function addMemberRequest(id: string, identifier: string): Promise<{ name: string }> {
  const res = await api.post<{ data: { member: { name: string } } }>(`/groups/${id}/members`, { identifier });
  return res.data.data.member;
}

export async function removeMemberRequest(id: string, userId: string): Promise<void> {
  await api.delete(`/groups/${id}/members/${userId}`);
}

export async function addGroupExpenseRequest(id: string, payload: CreateGroupExpensePayload): Promise<void> {
  await api.post(`/groups/${id}/expenses`, payload);
}

export async function listGroupExpensesRequest(id: string): Promise<GroupExpenseItem[]> {
  const res = await api.get<{ data: { items: GroupExpenseItem[] } }>(`/groups/${id}/expenses`, {
    params: { limit: 20 },
  });
  return res.data.data.items;
}

export async function deleteGroupExpenseRequest(id: string, expenseId: string): Promise<void> {
  await api.delete(`/groups/${id}/expenses/${expenseId}`);
}

export async function createSettlementRequest(id: string, payload: CreateSettlementPayload): Promise<void> {
  await api.post(`/groups/${id}/settlements`, payload);
}

export async function listSettlementsRequest(id: string): Promise<SettlementItem[]> {
  const res = await api.get<{ data: { items: SettlementItem[] } }>(`/groups/${id}/settlements`, {
    params: { limit: 20 },
  });
  return res.data.data.items;
}
