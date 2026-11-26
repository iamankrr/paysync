import type { CardSecrets, VirtualCard } from "../types/cards";
import { api } from "./client";

export async function getMyCardRequest(): Promise<VirtualCard> {
  const res = await api.get<{ data: { card: VirtualCard } }>("/cards/me");
  return res.data.data.card;
}

export async function setCardFrozenRequest(frozen: boolean): Promise<VirtualCard> {
  const res = await api.post<{ data: { card: VirtualCard } }>(frozen ? "/cards/freeze" : "/cards/unfreeze");
  return res.data.data.card;
}

export async function requestPhysicalCardRequest(): Promise<VirtualCard> {
  const res = await api.post<{ data: { card: VirtualCard } }>("/cards/physical-request");
  return res.data.data.card;
}

export async function revealCardRequest(password: string): Promise<CardSecrets> {
  const res = await api.post<{ data: CardSecrets }>("/cards/reveal", { password });
  return res.data.data;
}
