import { useEffect, useState, type FormEvent } from "react";
import { getErrorMessage } from "../../api/client";
import { createExpenseRequest, suggestCategoryRequest, updateExpenseRequest } from "../../api/expenses";
import { Button } from "../ui/Button";
import { ErrorBanner } from "../ui/ErrorBanner";
import { Input } from "../ui/Input";
import { Modal } from "../ui/Modal";
import { Select } from "../ui/Select";
import { useDebounce } from "../../hooks/useDebounce";
import { useToast } from "../../hooks/useToast";
import type { ExpenseCategory, ExpenseItem, FlowType, PaymentMethod } from "../../types/expense";
import {
  CATEGORY_META,
  PAYMENT_METHODS,
  PAYMENT_METHOD_LABELS,
  categoriesFor,
  defaultCategory,
} from "../../utils/categories";
import { toIstDateInput } from "../../utils/format";
import { validateAmount } from "../../utils/validation";

interface ExpenseFormModalProps {
  initial: ExpenseItem | null;
  onClose: () => void;
  onSaved: () => void;
}

export function ExpenseFormModal({ initial, onClose, onSaved }: ExpenseFormModalProps) {
  const { showToast } = useToast();
  const editing = initial !== null;

  const [type, setType] = useState<FlowType>(initial?.type ?? "EXPENSE");
  const [amount, setAmount] = useState(initial ? String(Number(initial.amount)) : "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [category, setCategory] = useState<ExpenseCategory>(initial?.category ?? "OTHER_EXPENSE");
  // User ne khud category chuni to auto-suggest band ho jata hai
  const [categoryTouched, setCategoryTouched] = useState(editing);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(initial?.paymentMethod ?? "UPI");
  const today = toIstDateInput(new Date().toISOString());
  const [date, setDate] = useState(initial ? toIstDateInput(initial.date) : today);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const debouncedDescription = useDebounce(description, 400);

  useEffect(() => {
    if (editing || categoryTouched) return;
    const text = debouncedDescription.trim();
    if (!text) return;

    let cancelled = false;
    suggestCategoryRequest(text, type)
      .then((c) => {
        if (!cancelled) setCategory(c);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [debouncedDescription, type, editing, categoryTouched]);

  function switchType(next: FlowType) {
    if (editing || next === type) return;
    setType(next);
    setCategory(defaultCategory(next));
    setCategoryTouched(false);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    const value = Number(amount);
    const problem = validateAmount(value, 0.01, 10000000);
    if (problem) {
      setError(problem);
      return;
    }

    setBusy(true);
    try {
      if (initial) {
        await updateExpenseRequest(initial.id, {
          amount: value,
          category,
          description: description.trim() || null,
          paymentMethod,
          date,
        });
        showToast("Record updated");
      } else {
        await createExpenseRequest({
          type,
          amount: value,
          category,
          description: description.trim() || undefined,
          paymentMethod,
          date,
        });
        showToast(type === "INCOME" ? "Income added" : "Expense added");
      }
      onSaved();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const segment = (value: FlowType, label: string) => (
    <button
      type="button"
      onClick={() => switchType(value)}
      disabled={editing && type !== value}
      className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40 ${
        type === value
          ? "bg-emerald-500 text-slate-950"
          : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
      }`}
    >
      {label}
    </button>
  );

  return (
    <Modal title={editing ? "Edit record" : "Add record"} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <ErrorBanner message={error} />

        <div className="flex gap-1 rounded-xl border border-slate-200 p-1 dark:border-slate-700">
          {segment("EXPENSE", "Expense")}
          {segment("INCOME", "Income")}
        </div>
        {editing && (
          <p className="-mt-2 text-xs text-slate-500 dark:text-slate-400">
            Type cannot be changed. Delete and add a new record instead.
          </p>
        )}

        <Input
          label="Amount (₹)"
          name="amount"
          type="number"
          inputMode="decimal"
          step="0.01"
          min="0.01"
          placeholder="Enter amount"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          required
        />

        <Input
          label="Description"
          name="description"
          maxLength={100}
          placeholder="Swiggy dinner, Uber to office, Salary..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />

        <div>
          <Select
            label="Category"
            name="category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value as ExpenseCategory);
              setCategoryTouched(true);
            }}
          >
            {categoriesFor(type).map((c) => (
              <option key={c} value={c}>
                {CATEGORY_META[c].label}
              </option>
            ))}
          </Select>
          {!categoryTouched && description.trim() && (
            <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">
              Category suggested from your description. You can change it.
            </p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Paid via"
            name="paymentMethod"
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
          >
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>
                {PAYMENT_METHOD_LABELS[m]}
              </option>
            ))}
          </Select>
          <Input
            label="Date"
            name="date"
            type="date"
            max={today}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </div>

        <Button type="submit" loading={busy}>
          {editing ? "Save changes" : type === "INCOME" ? "Add income" : "Add expense"}
        </Button>
      </form>
    </Modal>
  );
}
