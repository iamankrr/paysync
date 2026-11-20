import { useMemo, useState, type FormEvent } from "react";
import { getErrorMessage } from "../../api/client";
import { addGroupExpenseRequest } from "../../api/groups";
import { useToast } from "../../hooks/useToast";
import type { CreateGroupExpensePayload, GroupMemberInfo, SplitType } from "../../types/group";
import { formatCurrency } from "../../utils/format";
import {
  equalShares,
  paiseToRupees,
  percentShares,
  percentToBps,
  rupeesToPaise,
} from "../../utils/split";
import { Button } from "../ui/Button";
import { ErrorBanner } from "../ui/ErrorBanner";
import { Input } from "../ui/Input";
import { Modal } from "../ui/Modal";
import { Select } from "../ui/Select";

interface AddGroupExpenseModalProps {
  groupId: string;
  members: GroupMemberInfo[];
  currentUserId: string;
  onClose: () => void;
  onSaved: () => void;
}

const splitTabs: { value: SplitType; label: string }[] = [
  { value: "EQUAL", label: "Equal" },
  { value: "EXACT", label: "Exact" },
  { value: "PERCENT", label: "Percent" },
];

const smallInput =
  "w-24 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-right text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-white";

export function AddGroupExpenseModal({
  groupId,
  members,
  currentUserId,
  onClose,
  onSaved,
}: AddGroupExpenseModalProps) {
  const { showToast } = useToast();
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [splitType, setSplitType] = useState<SplitType>("EQUAL");
  const [selected, setSelected] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(members.map((m) => [m.userId, true])),
  );
  const [exactVals, setExactVals] = useState<Record<string, string>>({});
  const [pctVals, setPctVals] = useState<Record<string, string>>({});
  const [multiPayer, setMultiPayer] = useState(false);
  const [payerId, setPayerId] = useState(currentUserId);
  const [payerVals, setPayerVals] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const totalPaise = rupeesToPaise(amount) ?? 0;

  const preview = useMemo(() => {
    const map: Record<string, number> = {};
    if (totalPaise <= 0) return map;

    if (splitType === "EQUAL") {
      const ids = members.filter((m) => selected[m.userId]).map((m) => m.userId);
      if (ids.length > 0) {
        equalShares(totalPaise, ids.length).forEach((p, i) => {
          map[ids[i]] = p;
        });
      }
    } else if (splitType === "EXACT") {
      for (const m of members) {
        const p = rupeesToPaise(exactVals[m.userId] ?? "");
        if (p) map[m.userId] = p;
      }
    } else {
      const bps = members.map((m) => percentToBps(pctVals[m.userId]));
      if (bps.every((b) => b !== null)) {
        const shares = percentShares(totalPaise, bps as number[]);
        if (shares) {
          members.forEach((m, i) => {
            if (shares[i] > 0) map[m.userId] = shares[i];
          });
        }
      }
    }
    return map;
  }, [splitType, members, selected, exactVals, pctVals, totalPaise]);

  const exactSum = members.reduce((t, m) => t + (rupeesToPaise(exactVals[m.userId] ?? "") ?? 0), 0);
  const pctSum = members.reduce((t, m) => t + (percentToBps(pctVals[m.userId]) ?? 0), 0);
  const payerSum = members.reduce((t, m) => t + (rupeesToPaise(payerVals[m.userId] ?? "") ?? 0), 0);

  const showShare = (userId: string) =>
    preview[userId] !== undefined ? formatCurrency(paiseToRupees(preview[userId])) : "—";

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    const desc = description.trim();
    if (!desc) {
      setError("Enter a description");
      return;
    }
    const total = rupeesToPaise(amount);
    if (total === null || total <= 0) {
      setError("Enter a valid amount (up to 2 decimal places)");
      return;
    }

    let paidBy: { userId: string; amount: number }[];
    if (!multiPayer) {
      paidBy = [{ userId: payerId, amount: total / 100 }];
    } else {
      paidBy = [];
      for (const m of members) {
        const raw = payerVals[m.userId] ?? "";
        if (raw.trim() === "") continue;
        const p = rupeesToPaise(raw);
        if (p === null || p <= 0) {
          setError(`Enter a valid amount for ${m.name}`);
          return;
        }
        paidBy.push({ userId: m.userId, amount: p / 100 });
      }
      if (paidBy.length === 0) {
        setError("Enter who paid and how much");
        return;
      }
      if (payerSum !== total) {
        setError(`Paid amounts add up to ${formatCurrency(paiseToRupees(payerSum))}, but the total is ${formatCurrency(paiseToRupees(total))}`);
        return;
      }
    }

    const base = { description: desc, amount: total / 100, paidBy };
    let payload: CreateGroupExpensePayload;

    if (splitType === "EQUAL") {
      const participants = members.filter((m) => selected[m.userId]).map((m) => m.userId);
      if (participants.length === 0) {
        setError("Select at least one person to split between");
        return;
      }
      payload = { ...base, splitType: "EQUAL", participants };
    } else if (splitType === "EXACT") {
      const splits: { userId: string; amount: number }[] = [];
      for (const m of members) {
        const raw = exactVals[m.userId] ?? "";
        if (raw.trim() === "") continue;
        const p = rupeesToPaise(raw);
        if (p === null) {
          setError(`Enter a valid amount for ${m.name}`);
          return;
        }
        if (p > 0) splits.push({ userId: m.userId, amount: p / 100 });
      }
      if (splits.length === 0 || exactSum !== total) {
        setError(`Amounts add up to ${formatCurrency(paiseToRupees(exactSum))}, but the total is ${formatCurrency(paiseToRupees(total))}`);
        return;
      }
      payload = { ...base, splitType: "EXACT", splits };
    } else {
      const splits: { userId: string; percent: number }[] = [];
      for (const m of members) {
        const bps = percentToBps(pctVals[m.userId]);
        if (bps === null) {
          setError(`Enter a valid percentage for ${m.name}`);
          return;
        }
        if (bps > 0) splits.push({ userId: m.userId, percent: bps / 100 });
      }
      if (pctSum !== 10000) {
        setError(`Percentages add up to ${pctSum / 100}%, they must add up to 100%`);
        return;
      }
      payload = { ...base, splitType: "PERCENT", splits };
    }

    setBusy(true);
    try {
      await addGroupExpenseRequest(groupId, payload);
      showToast("Expense added to the group");
      onSaved();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const rowClass = "flex items-center justify-between gap-3 py-2";

  return (
    <Modal title="Add group expense" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <ErrorBanner message={error} />

        <Input
          label="Description"
          name="description"
          maxLength={100}
          placeholder="Restaurant dinner, Cab, Hotel..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
        />
        <Input
          label="Total amount (₹)"
          name="amount"
          type="number"
          inputMode="decimal"
          step="0.01"
          min="0.01"
          placeholder="Enter total bill"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          required
        />

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Paid by</span>
            <button
              type="button"
              onClick={() => setMultiPayer((v) => !v)}
              className="text-xs font-medium text-emerald-600 hover:underline dark:text-emerald-400"
            >
              {multiPayer ? "One person paid" : "Multiple people paid"}
            </button>
          </div>
          {!multiPayer ? (
            <Select name="payer" value={payerId} onChange={(e) => setPayerId(e.target.value)}>
              {members.map((m) => (
                <option key={m.userId} value={m.userId}>
                  {m.userId === currentUserId ? `${m.name} (you)` : m.name}
                </option>
              ))}
            </Select>
          ) : (
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 px-3 dark:divide-slate-800 dark:border-slate-700">
              {members.map((m) => (
                <div key={m.userId} className={rowClass}>
                  <span className="text-sm text-slate-700 dark:text-slate-300">{m.name}</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min="0"
                    placeholder="0"
                    aria-label={`Amount paid by ${m.name}`}
                    value={payerVals[m.userId] ?? ""}
                    onChange={(e) => setPayerVals((v) => ({ ...v, [m.userId]: e.target.value }))}
                    className={smallInput}
                  />
                </div>
              ))}
              <p className="py-2 text-xs text-slate-500 dark:text-slate-400">
                Paid {formatCurrency(paiseToRupees(payerSum))} of {formatCurrency(paiseToRupees(totalPaise))}
              </p>
            </div>
          )}
        </div>

        <div>
          <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">Split</span>
          <div className="flex gap-1 rounded-xl border border-slate-200 p-1 dark:border-slate-700">
            {splitTabs.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => setSplitType(t.value)}
                className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  splitType === t.value
                    ? "bg-emerald-500 text-slate-950"
                    : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200 px-3 dark:divide-slate-800 dark:border-slate-700">
            {members.map((m) => (
              <div key={m.userId} className={rowClass}>
                {splitType === "EQUAL" ? (
                  <label className="flex min-w-0 flex-1 items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={Boolean(selected[m.userId])}
                      onChange={(e) => setSelected((s) => ({ ...s, [m.userId]: e.target.checked }))}
                      className="h-4 w-4 accent-emerald-500"
                    />
                    <span className="truncate">{m.name}</span>
                  </label>
                ) : (
                  <span className="min-w-0 flex-1 truncate text-sm text-slate-700 dark:text-slate-300">{m.name}</span>
                )}

                {splitType === "EXACT" && (
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min="0"
                    placeholder="₹0"
                    aria-label={`Amount for ${m.name}`}
                    value={exactVals[m.userId] ?? ""}
                    onChange={(e) => setExactVals((v) => ({ ...v, [m.userId]: e.target.value }))}
                    className={smallInput}
                  />
                )}
                {splitType === "PERCENT" && (
                  <input
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min="0"
                    max="100"
                    placeholder="%"
                    aria-label={`Percent for ${m.name}`}
                    value={pctVals[m.userId] ?? ""}
                    onChange={(e) => setPctVals((v) => ({ ...v, [m.userId]: e.target.value }))}
                    className={smallInput}
                  />
                )}

                <span className="w-24 text-right text-sm font-medium text-slate-900 dark:text-white">
                  {showShare(m.userId)}
                </span>
              </div>
            ))}
          </div>

          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            {splitType === "EQUAL" && "Any leftover paisa goes to the first people in the list, so nothing is lost."}
            {splitType === "EXACT" &&
              `Entered ${formatCurrency(paiseToRupees(exactSum))} of ${formatCurrency(paiseToRupees(totalPaise))}`}
            {splitType === "PERCENT" && `Total: ${pctSum / 100}% of 100%`}
          </p>
        </div>

        <Button type="submit" loading={busy}>
          Add expense
        </Button>
      </form>
    </Modal>
  );
}
