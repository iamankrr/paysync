export interface PaymentOrder {
  orderId: string;
  /** Paise, as Razorpay checkout expects */
  amount: number;
  currency: string;
  keyId: string;
}

/** Order for "pay from card/UPI and send" (server also tells us who receives it) */
export interface SendPaymentOrder extends PaymentOrder {
  recipientName: string;
}

export interface SendOrderPayload {
  to: string;
  amount: number;
  note?: string;
}

export interface VerifyPaymentPayload {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}

export interface VerifyPaymentResult {
  status: "PAID";
  amount: string;
  balance: string;
  transactionId: string;
  replayed: boolean;
  /** Present when the payment was a pay-and-send order */
  sent?: { transactionId: string; recipientName: string } | null;
}

/** A card used to pay. Only brand + last 4 digits are ever stored. */
export interface UsedCard {
  id: string;
  network: string;
  last4: string;
  cardType: string | null;
  issuer: string | null;
  useCount: number;
  lastUsedAt: string;
}

export interface RazorpaySuccess {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

export interface RazorpayFailure {
  error: { code?: string; description?: string; reason?: string };
}

export interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  order_id: string;
  name: string;
  description: string;
  prefill?: { name?: string; email?: string; contact?: string };
  theme?: { color?: string };
  remember_customer?: boolean;
  handler: (response: RazorpaySuccess) => void;
  modal?: { ondismiss?: () => void };
}

export interface RazorpayInstance {
  open: () => void;
  on: (event: "payment.failed", cb: (response: RazorpayFailure) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance;
  }
}
