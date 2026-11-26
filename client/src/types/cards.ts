export interface VirtualCard {
  id: string;
  holderName: string;
  maskedNumber: string;
  last4: string;
  expiry: string;
  status: "ACTIVE" | "FROZEN";
  physicalRequested: boolean;
}

export interface CardSecrets {
  number: string;
  cvv: string;
  expiry: string;
}
