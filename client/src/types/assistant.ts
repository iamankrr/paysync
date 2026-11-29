export interface AssistantReply {
  answer: string;
  intent: string;
  period: "THIS_MONTH" | "LAST_MONTH";
  sources: string[];
  generatedBy: "rules" | "gemini";
}
