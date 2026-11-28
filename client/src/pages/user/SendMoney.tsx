import { CheckCircle2, CreditCard, ShieldCheck, Wallet } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { getErrorMessage, setPaymentPin } from "../../api/client";
import { getPinStatusRequest, type PinStatus } from "../../api/pin";
import { createSendOrderRequest, listUsedCardsRequest, verifyPaymentRequest } from "../../api/payments";
import { getWalletRequest, lookupRecipientRequest, sendMoneyRequest } from "../../api/wallet";
import { Button } from "../../components/ui/Button";
import { ErrorBanner } from "../../components/ui/ErrorBanner";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import { formatCurrency } from "../../utils/format";
import { loadRazorpay } from "../../utils/loadRazorpay";
import { validateAmount } from "../../utils/validation";

type Step = "form" | "confirm" | "success";
type PayFrom = "wallet" | "gateway";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[6-9]\d{9}$/;

const outlineBtn =
  "flex w-full items-center justify-center rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800";

export default function SendMoney() {
  const { showToast } = useToast();
  const { user } = useAuth();
  const [params] = useSearchParams();
  const [balance, setBalance] = useState<number | null>(null);
  const [step, setStep] = useState<Step>("form");
  // Prefill from "Send again" links (?to=email). Only a valid email or mobile number is accepted.
  const [to, setTo] = useState(() => {
    const q = (params.get("to") ?? "").trim();
    return EMAIL_RE.test(q) || PHONE_RE.test(q) ? q : "";
  });
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [receiverName, setReceiverName] = useState("");
  const [payFrom, setPayFrom] = useState<PayFrom>("wallet");
  const [paidVia, setPaidVia] = useState<PayFrom>("wallet");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // After a failed verification the money may already be deducted, so block a second payment
  const [locked, setLocked] = useState(false);
  const idemKey = useRef(crypto.randomUUID());
  const [lastCard, setLastCard] = useState("");
  const [pinStatus, setPinStatus] = useState<PinStatus | null>(null);
  const [pin, setPin] = useState("");
  // True while Razorpay's popup is open and unresolved, so closing it counts as "cancelled"
  const popupOpen = useRef(false);

  useEffect(() => {
    let cancelled = false;
    getWalletRequest()
      .then((w) => {
        if (!cancelled) setBalance(Number(w.balance));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    listUsedCardsRequest()
      .then((cards) => {
        if (!cancelled && cards[0]) setLastCard(`${cards[0].network} ••${cards[0].last4}`);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    getPinStatusRequest()
      .then((s) => {
        if (!cancelled) setPinStatus(s);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const amountValue = Number(amount);

  async function handleContinue(e: FormEvent) {
    e.preventDefault();
    setError("");

    const target = to.trim();
    const validTarget = target.includes("@") ? EMAIL_RE.test(target) : PHONE_RE.test(target);
    if (!validTarget) {
      setError("Enter a valid email or 10-digit mobile number");
      return;
    }
    const problem = validateAmount(amountValue, 1, 50000);
    if (problem) {
      setError(problem);
      return;
    }
    if (pinStatus && amountValue > pinStatus.remainingToday) {
      setError(`Daily send limit reached. You can still send ${formatCurrency(pinStatus.remainingToday)} today.`);
      return;
    }
    if (payFrom === "wallet" && balance !== null && amountValue > balance) {
      setError("Insufficient wallet balance. Choose Card / UPI to pay directly, or add money first.");
      return;
    }

    setBusy(true);
    try {
      const name = await lookupRecipientRequest(target);
      setReceiverName(name);
      setStep("confirm");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function sendFromWallet() {
    setError("");
    setBusy(true);
    try {
      const result = await sendMoneyRequest(
        { to: to.trim(), amount: amountValue, note: note.trim() || undefined },
        idemKey.current,
      );
      setBalance(Number(result.balance));
      setPaidVia("wallet");
      setStep("success");
      showToast(`${formatCurrency(amountValue)} sent to ${result.receiver.name}`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setPaymentPin(null);
      setBusy(false);
    }
  }

  async function sendWithGateway() {
    setError("");
    setBusy(true);
    try {
      // 1) Server creates the order for this exact amount and receiver
      const order = await createSendOrderRequest({
        to: to.trim(),
        amount: amountValue,
        note: note.trim() || undefined,
      });
      setPaymentPin(null);
      await loadRazorpay();
      if (!window.Razorpay) throw new Error("Payment window is not available. Please refresh and try again.");

      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        order_id: order.orderId,
        name: "PaySync",
        description: `Payment to ${order.recipientName} (test mode)`,
        prefill: { name: user?.name, email: user?.email, contact: user?.phone ?? undefined },
        theme: { color: "#0070E0" },
        remember_customer: true,
        handler: (response) => {
          popupOpen.current = false;
          // 2) Never trust the popup: the server re-checks the signature, then credits and forwards in one step
          verifyPaymentRequest({
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
          })
            .then(async (result) => {
              setReceiverName(result.sent?.recipientName ?? order.recipientName);
              try {
                const w = await getWalletRequest();
                setBalance(Number(w.balance));
              } catch {
                /* balance refresh is best effort */
              }
              setPaidVia("gateway");
              setStep("success");
              showToast(`${formatCurrency(amountValue)} sent to ${result.sent?.recipientName ?? order.recipientName}`);
            })
            .catch((err) => {
              setLocked(true);
              setError(
                `${getErrorMessage(err)} If money was deducted, it will be confirmed automatically. Please do not pay again, check Transactions.`,
              );
            })
            .finally(() => setBusy(false));
        },
        modal: {
          ondismiss: () => {
            if (popupOpen.current) {
              popupOpen.current = false;
              setBusy(false);
              showToast("Payment cancelled");
            }
          },
        },
      });
      rzp.on("payment.failed", (response) => {
        popupOpen.current = false;
        setBusy(false);
        setError(response.error.description ?? "The bank declined this payment. You have not been charged.");
      });
      popupOpen.current = true;
      rzp.open();
    } catch (err) {
      setPaymentPin(null);
      setError(getErrorMessage(err));
      setBusy(false);
    }
  }

  function handleConfirm() {
    if (pinStatus?.hasPin) {
      if (!/^\d{4}$/.test(pin)) {
        setError("Enter your 4-digit payment PIN");
        return;
      }
      setPaymentPin(pin);
    }
    if (payFrom === "wallet") void sendFromWallet();
    else void sendWithGateway();
  }

  function backToEdit() {
    idemKey.current = crypto.randomUUID();
    setError("");
    setStep("form");
  }

  function reset() {
    idemKey.current = crypto.randomUUID();
    setTo("");
    setAmount("");
    setNote("");
    setReceiverName("");
    setPayFrom("wallet");
    setLocked(false);
    setPin("");
    getPinStatusRequest().then(setPinStatus).catch(() => undefined);
    setError("");
    setStep("form");
  }

  const options: { id: PayFrom; title: string; sub: string; Icon: typeof Wallet }[] = [
    {
      id: "wallet",
      title: "PaySync wallet",
      sub: balance !== null ? `Balance ${formatCurrency(balance)}` : "Use your wallet balance",
      Icon: Wallet,
    },
    { id: "gateway", title: "Card / UPI", sub: lastCard ? `Last used: ${lastCard}` : "Pay directly, no top-up needed", Icon: CreditCard },
  ];

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy dark:text-white">Send Money</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Send money to another PaySync user from your wallet or directly with card / UPI.
          {balance !== null && <span className="ml-2">Available: {formatCurrency(balance)}</span>}
        </p>
      </div>

      {step === "form" && (
        <form onSubmit={handleContinue} className="space-y-4">
          <ErrorBanner message={error} />
          <label htmlFor="to" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Recipient email or mobile
          </label>
          <input
            id="to"
            name="to"
            placeholder="rahul@test.com or 9123456780"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            required
          />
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
          />
          <label htmlFor="note" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Note (optional)
          </label>
          <input
            id="note"
            name="note"
            maxLength={100}
            placeholder="Dinner, rent, ..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />

          <fieldset>
            <legend className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">Pay from</legend>
            <div role="radiogroup" aria-label="Pay from" className="grid grid-cols-2 gap-3">
              {options.map(({ id, title, sub, Icon }) => {
                const on = payFrom === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setPayFrom(id)}
                    className={`rounded-xl border p-3 text-left transition focus-visible:outline-2 focus-visible:outline-brand-600 ${
                      on
                        ? "border-brand-500 bg-brand-50 dark:bg-brand-500/10"
                        : "border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                    }`}
                  >
                    <Icon className={`h-5 w-5 ${on ? "text-brand-600" : "text-slate-500"}`} />
                    <span className="mt-2 block text-sm font-semibold text-navy dark:text-white">{title}</span>
                    <span className="block text-xs text-slate-500 dark:text-slate-400">{sub}</span>
                  </button>
                );
              })}
            </div>
            {payFrom === "gateway" && (
              <p className="mt-2 flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  Test mode: no real money moves. Try UPI <b>success@razorpay</b> or the test cards shown in the payment
                  window.
                </span>
              </p>
            )}
          </fieldset>

          <Button type="submit" loading={busy}>
            Continue
          </Button>
        </form>
      )}

      {step === "confirm" && (
        <div className="space-y-5">
          <h2 className="text-base font-semibold text-navy dark:text-white">Confirm payment</h2>
          <ErrorBanner message={error} />
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">To</dt>
              <dd className="text-right font-medium text-navy dark:text-white">
                {receiverName}
                <span className="block text-xs font-normal text-slate-500 dark:text-slate-400">{to.trim()}</span>
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Amount</dt>
              <dd className="text-lg font-bold text-navy dark:text-white">{formatCurrency(amountValue)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Pay from</dt>
              <dd className="text-right text-navy dark:text-white">
                {payFrom === "wallet" ? "PaySync wallet" : "Card / UPI (Razorpay test mode)"}
              </dd>
            </div>
            {note.trim() && (
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500 dark:text-slate-400">Note</dt>
                <dd className="text-right text-navy dark:text-white">{note.trim()}</dd>
              </div>
            )}
          </dl>
          {pinStatus?.hasPin && (
            <div>
              <label htmlFor="pin" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Payment PIN
              </label>
              <input
                id="pin"
                name="pin"
                type="password"
                inputMode="numeric"
                autoComplete="off"
                maxLength={4}
                placeholder="4-digit PIN"
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
              />
            </div>
          )}
          <div className="space-y-2">
            <Button type="button" onClick={handleConfirm} loading={busy} disabled={locked}>
              {payFrom === "wallet" ? "Confirm & send" : `Pay ${formatCurrency(amountValue)} & send`}
            </Button>
            {locked ? (
              <a href="/transactions" className={outlineBtn}>
                Check transactions
              </a>
            ) : (
              <button type="button" onClick={backToEdit} disabled={busy} className={outlineBtn}>
                Edit details
              </button>
            )}
          </div>
        </div>
      )}

      {step === "success" && (
        <div className="flex flex-col items-center space-y-3 text-center">
          <CheckCircle2 className="h-14 w-14 text-emerald-500" aria-hidden="true" />
          <h2 className="text-xl font-bold text-navy dark:text-white">Payment successful</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {formatCurrency(amountValue)} sent to {receiverName}
            {paidVia === "gateway" && " via Card / UPI (test mode)"}
          </p>
          {balance !== null && (
            <p className="text-sm text-slate-700 dark:text-slate-300">
              {paidVia === "gateway" ? "Wallet balance: " : "New balance: "}
              <span className="font-semibold">{formatCurrency(balance)}</span>
            </p>
          )}
          <div className="mt-4 w-full space-y-2">
            <Button type="button" onClick={reset} className="w-full">
              Send another
            </Button>
            <a href="/transactions" className={outlineBtn}>
              View transactions
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
