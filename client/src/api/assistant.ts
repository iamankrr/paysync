import type { AssistantReply } from "../types/assistant";
import { api } from "./client";

export async function askAssistantRequest(question: string): Promise<AssistantReply> {
  const res = await api.post<{ data: AssistantReply }>("/assistant/ask", { question });
  return res.data.data;
}
