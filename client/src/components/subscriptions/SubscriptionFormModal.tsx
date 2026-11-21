import { useState, type FormEvent } from "react";
import { getErrorMessage } from "../../api/client";
import { createSubscriptionRequest, updateSubscriptionRequest } from "../../api/subscriptions";
import { useToast } from "../../hooks/useToast";
import type { BillingCycle, SubscriptionItem } from "../../types/subscription";
import { toIstDateInput } from "../../utils/format";
import { validateAmount } from "../../utils/validation";
import { Button } from "../ui/Button";
import { ErrorBanner } from "../ui/ErrorBanner";
import { Input } from "../ui/Input";
import { Modal } from "../ui/Modal";
import { Select } from "../ui/Select";

interface SubscriptionFormModalProps {
  initial: SubscriptionItem | null;
  onClose: () => void;
  onSaved: () => void;
}

const PRESETS = ["Netflix", "Spotify", "Amazon Prime", "Disney+ Hotstar", "YouTube Premium"];

export const CYCLE_LABEL: Record<BillingCycle, string> = {
  WEEKLY: "Weekly",
  MONTHLY: "Monthly",
  QUARTERLY: "Every 3 months",
  YEARLY: "Yearly",
};

export function SubscriptionFormModal({ initial, onClose, onSaved }: SubscriptionFormModalProps) {
  const { showToast } = useToast();
  const editing = initial !== null;

  const [name, setName] = useState(initial?.name ?? "");
  const [amount, setAmount] = useState(initial ? String(Number(initial.amount)) : "");
  const [cycle, setCycle] = useState<BillingCycle>(initial?.billingCycle ?? "MONTHLY");
  const [date, setDate] = useState(initial?.nextPaymentDate ?? toIstDateInput(new Date().toISOString()));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError("Name must be at least 2 characters");
      return;
    }
    const value = Number(amount);
    const problem = validateAmount(value, 1, 10000000);
    if (problem) {
      setError(problem);
      return;
    }
    if (!date) {
      setError("Choose the next payment date");
      return;
    }

    setBusy(true);
    try {
      if (initial) {
        // Date tabhi bhejte hain jab badli ho, warna month-end wala anchor din bigad sakta hai
        await updateSubscriptionRequest(initial.id, {
          name: trimmed,
          amount: value,
          billingCycle: cycle,
          ...(date !== initial.nextPaymentDate ? { nextPaymentDate: date } : {}),
        });
        showToast("Subscription updated");
      } else {
        await createSubscriptionRequest({ name: trimmed, amount: value, billingCycle: cycle, nextPaymentDate: date });
        showToast("Subscription added");
      }
      onSaved();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={editing ? "Edit subscription" : "Add subscription"} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <ErrorBanner message={error} />

        <div>
          <Input
            label="Name"
            name="name"
            maxLength={50}
            placeholder="Netflix, Spotify, Gym..."
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          {!editing && (
            <div className="mt-2 flex flex-wrap gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setName(p)}
                  className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600 transition hover:border-emerald-500 hover:bg-emerald-500/10 dark:border-slate-700 dark:text-slate-300"
                >
                  {p}
                </button>
              ))}
            </div>
          )}
        </div>

        <Input
          label="Amount per payment (₹)"
          name="amount"
          type="number"
          inputMode="decimal"
          step="0.01"
          min="1"
          placeholder="Enter the amount you are charged"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          required
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Billing cycle" name="cycle" value={cycle} onChange={(e) => setCycle(e.target.value as BillingCycle)}>
            {(Object.keys(CYCLE_LABEL) as BillingCycle[]).map((c) => (
              <option key={c} value={c}>
                {CYCLE_LABEL[c]}
              </option>
            ))}
          </Select>
          <Input
            label="Next payment date"
            name="date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </div>

        <Button type="submit" loading={busy}>
          {editing ? "Save changes" : "Add subscription"}
        </Button>
      </form>
    </Modal>
  );
}
