import { ShieldCheck } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { createPaymentOrderRequest, verifyPaymentRequest } from "../../api/payments";
import { getErrorMessage } from "../../api/client";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import { loadRazorpay } from "../../utils/loadRazorpay";
import { formatCurrency } from "../../utils/format";
import { validateAmount } from "../../utils/validation";
import { Button } from "../ui/Button";
import { ErrorBanner } from "../ui/ErrorBanner";
import { PaymentResultModal, type PaymentView } from "./PaymentResultModal";

const quickAmounts = [500, 1000, 2000, 5000];

interface Props {
  /** Called after the server has verified the payment and credited the wallet */
  onPaid: () => void;
}

export function AddMoneyCard({ onPaid }: Props) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  const [starting, setStarting] = useState(false);
  const [view, setView] = useState<PaymentView | null>(null);
  // True while Razorpay's popup is open and unresolved, so closing it counts as "cancelled"
  const popupOpen = useRef(false);

  async function pay(e?: FormEvent) {
    e?.preventDefault();
    setError("");

    const value = Number(amount);
    const problem = validateAmount(value, 1, 50000);
    if (problem) {
      setError(problem);
      return;
    }

    setStarting(true);
    try {
      // 1) Server creates the order. The amount is fixed there, the browser cannot change it later
      const order = await createPaymentOrderRequest(value);
      await loadRazorpay();
      if (!window.Razorpay) throw new Error("Payment window is not available. Please refresh and try again.");

      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        order_id: order.orderId,
        name: "PaySync",
        description: "Wallet top-up (test mode)",
        prefill: { name: user?.name, email: user?.email, contact: user?.phone ?? undefined },
        theme: { color: "#0070E0" },
        // Lets Razorpay offer "save this card". The card stays in Razorpay's vault, never in our database
        remember_customer: true,
        handler: (response) => {
          popupOpen.current = false;
          setView({ kind: "verifying" });
          // 2) Never trust the popup: the server re-checks Razorpay's signature before crediting
          verifyPaymentRequest({
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
          })
            .then((result) => {
              setView({ kind: "success", amount: result.amount, balance: result.balance, transactionId: result.transactionId });
              setAmount("");
              onPaid();
            })
            .catch((err) => {
              setView({
                kind: "failed",
                message: `${getErrorMessage(err)} If money was deducted, it will be confirmed automatically. Please do not pay again.`,
              });
            });
        },
        modal: {
          ondismiss: () => {
            if (popupOpen.current) {
              popupOpen.current = false;
              showToast("Payment cancelled");
            }
          },
        },
      });
      rzp.on("payment.failed", (response) => {
        popupOpen.current = false;
        setView({
          kind: "failed",
          message: response.error.description ?? "The bank declined this payment. You have not been charged.",
        });
      });
      popupOpen.current = true;
      rzp.open();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setStarting(false);
    }
  }

  return (
    <>
      <h2 className="text-base font-semibold text-navy dark:text-white">Add money</h2>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">₹1 to ₹50,000 per top-up. UPI, cards and net banking.</p>

      <form onSubmit={(e) => void pay(e)} className="mt-4 space-y-4">
        <ErrorBanner message={error} />
        <div className="flex flex-wrap gap-2">
          {quickAmounts.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => setAmount(String(q))}
              className="rounded-full border border-slate-200 px-4 py-1.5 text-sm font-medium text-slate-700 transition hover:border-brand-500 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-600 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-brand-500/10"
            >
              ₹{q.toLocaleString("en-IN")}
            </button>
          ))}
        </div>
        <label htmlFor="amount" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
          Amount (₹)
        </label>
        <input
          id="amount"
          name="amount"
          type="number"
          inputMode="decimal"
          step="0.01"
          min="1"
          placeholder="Enter amount"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          required
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder-slate-500 dark:[color-scheme:dark]"
        />
        <Button type="submit" loading={starting} className="w-full">
          {Number(amount) >= 1 ? `Pay ${formatCurrency(Number(amount))}` : "Add money"}
        </Button>
        <p className="flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <span>
            Test mode: secured by Razorpay, no real money moves. Try UPI <b>success@razorpay</b> or the test cards shown
            inside the payment window.
          </span>
        </p>
      </form>

      {view && (
        <PaymentResultModal
          view={view}
          onClose={() => setView(null)}
          onRetry={() => {
            setView(null);
            void pay();
          }}
        />
      )}
    </>
  );
}
