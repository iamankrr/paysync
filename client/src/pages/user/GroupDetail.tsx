import { ArrowLeft, ArrowRight, Plus, Trash2, UserMinus, UserPlus } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { getErrorMessage } from "../../api/client";
import {
  addMemberRequest,
  createSettlementRequest,
  deleteGroupExpenseRequest,
  getGroupRequest,
  listGroupExpensesRequest,
  listSettlementsRequest,
  removeMemberRequest,
} from "../../api/groups";
import { AddGroupExpenseModal } from "../../components/groups/AddGroupExpenseModal";
import { ErrorBanner } from "../../components/ui/ErrorBanner";
import { ListSkeleton } from "../../components/ui/ListSkeleton";
import { Modal } from "../../components/ui/Modal";
import { useAuth } from "../../hooks/useAuth";
import { useToast } from "../../hooks/useToast";
import type { GroupDetailData, GroupExpenseItem, SettlementItem, SplitType } from "../../types/group";
import { formatCurrency, formatDate } from "../../utils/format";

interface PendingAction {
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
  run: () => Promise<void>;
}

const SPLIT_LABEL: Record<SplitType, string> = {
  EQUAL: "Equal split",
  EXACT: "Exact amounts",
  PERCENT: "Percentage split",
};

const cardClass =
  "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900";
const iconButtonClass =
  "rounded-lg p-2 text-slate-500 hover:bg-red-500/10 hover:text-red-500 dark:text-slate-400";

export default function GroupDetail() {
  const { id = "" } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();
  const me = user?.id ?? "";

  const [detail, setDetail] = useState<GroupDetailData | null>(null);
  const [expenses, setExpenses] = useState<GroupExpenseItem[]>([]);
  const [settlements, setSettlements] = useState<SettlementItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [showAdd, setShowAdd] = useState(false);
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [pendingBusy, setPendingBusy] = useState(false);
  const [identifier, setIdentifier] = useState("");
  const [addingMember, setAddingMember] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getGroupRequest(id), listGroupExpensesRequest(id), listSettlementsRequest(id)])
      .then(([d, e, s]) => {
        if (cancelled) return;
        setDetail(d);
        setExpenses(e);
        setSettlements(s);
        setError("");
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id, refreshKey]);

  const reload = () => setRefreshKey((k) => k + 1);

  async function runPending() {
    if (!pending) return;
    setPendingBusy(true);
    try {
      await pending.run();
      setPending(null);
      reload();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setPendingBusy(false);
    }
  }

  async function handleAddMember(e: FormEvent) {
    e.preventDefault();
    const value = identifier.trim();
    if (value.length < 3) {
      showToast("Enter an email or mobile number", "error");
      return;
    }
    setAddingMember(true);
    try {
      const member = await addMemberRequest(id, value);
      showToast(`${member.name} added to the group`);
      setIdentifier("");
      reload();
    } catch (err) {
      showToast(getErrorMessage(err), "error");
    } finally {
      setAddingMember(false);
    }
  }

  if (loading) {
    return <ListSkeleton rows={5} />;
  }

  if (!detail) {
    return (
      <div className="space-y-4">
        <Link to="/groups" className="flex items-center gap-1 text-sm text-emerald-600 hover:underline dark:text-emerald-400">
          <ArrowLeft className="h-4 w-4" /> Back to groups
        </Link>
        <ErrorBanner message={error || "Group not found"} />
      </div>
    );
  }

  const isCreator = detail.group.createdById === me;
  const myBalance = Number(detail.myBalance);

  return (
    <div className="space-y-6">
      <div>
        <Link to="/groups" className="flex items-center gap-1 text-sm text-emerald-600 hover:underline dark:text-emerald-400">
          <ArrowLeft className="h-4 w-4" /> All groups
        </Link>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{detail.group.name}</h1>
          <button
            onClick={() => setShowAdd(true)}
            className="flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
          >
            <Plus className="h-4 w-4" />
            Add expense
          </button>
        </div>
      </div>

      <ErrorBanner message={error} />

      <div
        className={`rounded-2xl p-5 text-white shadow-lg ${
          myBalance > 0
            ? "bg-gradient-to-br from-emerald-500 to-teal-600"
            : myBalance < 0
              ? "bg-gradient-to-br from-rose-500 to-orange-500"
              : "bg-gradient-to-br from-slate-600 to-slate-700"
        }`}
      >
        <p className="text-sm opacity-90">Your balance in this group</p>
        <p className="mt-1 text-3xl font-bold">
          {myBalance > 0 && `You are owed ${formatCurrency(myBalance)}`}
          {myBalance < 0 && `You owe ${formatCurrency(Math.abs(myBalance))}`}
          {myBalance === 0 && "You are all settled up"}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className={cardClass}>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Balances</h2>
            <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
              {detail.balances.map((b) => {
                const net = Number(b.net);
                return (
                  <div key={b.userId} className="flex items-center justify-between py-2.5 text-sm">
                    <span className="text-slate-800 dark:text-slate-200">
                      {b.name}
                      {b.userId === me && " (you)"}
                    </span>
                    <span
                      className={
                        net > 0
                          ? "font-semibold text-emerald-600 dark:text-emerald-400"
                          : net < 0
                            ? "font-semibold text-rose-600 dark:text-rose-400"
                            : "text-slate-500 dark:text-slate-400"
                      }
                    >
                      {net > 0 && `gets back ${formatCurrency(net)}`}
                      {net < 0 && `owes ${formatCurrency(Math.abs(net))}`}
                      {net === 0 && "settled"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className={cardClass}>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Suggested settlements</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              The fewest payments needed to clear everything. Marking one as paid only records it in this group. It
              does not move wallet money.
            </p>
            <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
              {detail.suggestions.length === 0 ? (
                <p className="py-4 text-center text-sm text-slate-500 dark:text-slate-400">
                  Nothing to settle. Everyone is square.
                </p>
              ) : (
                detail.suggestions.map((s) => {
                  const involvesMe = s.from.userId === me || s.to.userId === me;
                  return (
                    <div key={`${s.from.userId}-${s.to.userId}`} className="flex items-center gap-3 py-3">
                      <div className="min-w-0 flex-1 text-sm text-slate-800 dark:text-slate-200">
                        <span className="font-medium">{s.from.userId === me ? "You" : s.from.name}</span>
                        <ArrowRight className="mx-1.5 inline h-4 w-4 text-slate-400" />
                        <span className="font-medium">{s.to.userId === me ? "You" : s.to.name}</span>
                      </div>
                      <span className="text-sm font-semibold text-slate-900 dark:text-white">
                        {formatCurrency(s.amount)}
                      </span>
                      {involvesMe && (
                        <button
                          onClick={() =>
                            setPending({
                              title: "Mark as paid?",
                              message: `${s.from.name} paid ${s.to.name} ${formatCurrency(s.amount)}. This records the settlement in the group only.`,
                              confirmLabel: "Mark as paid",
                              run: () =>
                                createSettlementRequest(id, {
                                  fromUserId: s.from.userId,
                                  toUserId: s.to.userId,
                                  amount: Number(s.amount),
                                }).then(() => showToast("Settlement recorded")),
                            })
                          }
                          className="rounded-lg border border-emerald-500/40 px-3 py-1.5 text-xs font-medium text-emerald-600 transition hover:bg-emerald-500/10 dark:text-emerald-400"
                        >
                          Mark as paid
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className={cardClass}>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">Expenses</h2>
            <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
              {expenses.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                  No expenses yet. Add the first one.
                </p>
              ) : (
                expenses.map((e) => {
                  const myShare = e.splits.find((s) => s.userId === me);
                  const canDelete = e.createdById === me || isCreator;
                  return (
                    <div key={e.id} className="flex items-start gap-3 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-900 dark:text-white">{e.description}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Paid by {e.payers.map((p) => `${p.name} (${formatCurrency(p.amount)})`).join(", ")} ·{" "}
                          {SPLIT_LABEL[e.splitType]} · {formatDate(e.date)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">
                          {formatCurrency(e.totalAmount)}
                        </p>
                        {myShare && (
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            your share {formatCurrency(myShare.amount)}
                          </p>
                        )}
                      </div>
                      {canDelete && (
                        <button
                          onClick={() =>
                            setPending({
                              title: "Delete this expense?",
                              message: `${e.description} · ${formatCurrency(e.totalAmount)}. Balances will be recalculated.`,
                              confirmLabel: "Delete",
                              danger: true,
                              run: () => deleteGroupExpenseRequest(id, e.id).then(() => showToast("Expense deleted")),
                            })
                          }
                          className={iconButtonClass}
                          aria-label="Delete expense"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
            {expenses.length >= 20 && (
              <p className="mt-3 text-center text-xs text-slate-500 dark:text-slate-400">Showing the latest 20 expenses.</p>
            )}
          </div>

          {settlements.length > 0 && (
            <div className={cardClass}>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">Settlement history</h2>
              <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                {settlements.map((s) => (
                  <div key={s.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <span className="text-slate-800 dark:text-slate-200">
                      {s.from.id === me ? "You" : s.from.name}
                      <ArrowRight className="mx-1.5 inline h-4 w-4 text-slate-400" />
                      {s.to.id === me ? "You" : s.to.name}
                      <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">
                        {formatDate(s.createdAt)}
                        {s.note ? ` · ${s.note}` : ""}
                      </span>
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-white">{formatCurrency(s.amount)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className={`${cardClass} h-fit`}>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Members ({detail.members.length})</h2>
          <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
            {detail.members.map((m) => {
              const memberIsCreator = m.userId === detail.group.createdById;
              const canRemove = !memberIsCreator && (isCreator || m.userId === me);
              return (
                <div key={m.userId} className="flex items-center gap-2 py-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-xs font-bold text-slate-950">
                    {m.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900 dark:text-white">
                      {m.name}
                      {m.userId === me && " (you)"}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {memberIsCreator ? "Group creator" : m.email}
                    </p>
                  </div>
                  {canRemove && (
                    <button
                      onClick={() =>
                        setPending({
                          title: m.userId === me ? "Leave this group?" : `Remove ${m.name}?`,
                          message:
                            m.userId === me
                              ? "You can leave only when your balance is settled."
                              : "They can be removed only when their balance is settled.",
                          confirmLabel: m.userId === me ? "Leave" : "Remove",
                          danger: true,
                          run: () =>
                            removeMemberRequest(id, m.userId).then(() => {
                              showToast(m.userId === me ? "You left the group" : "Member removed");
                            }),
                        })
                      }
                      className={iconButtonClass}
                      aria-label={m.userId === me ? "Leave group" : `Remove ${m.name}`}
                    >
                      <UserMinus className="h-4 w-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <form onSubmit={handleAddMember} className="mt-4 space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
            <label htmlFor="addMember" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              Add a member
            </label>
            <input
              id="addMember"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="Email or mobile number"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder-slate-500"
            />
            <button
              type="submit"
              disabled={addingMember}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <UserPlus className="h-4 w-4" />
              {addingMember ? "Adding..." : "Add member"}
            </button>
          </form>
        </div>
      </div>

      {showAdd && (
        <AddGroupExpenseModal
          groupId={id}
          members={detail.members}
          currentUserId={me}
          onClose={() => setShowAdd(false)}
          onSaved={() => {
            setShowAdd(false);
            reload();
          }}
        />
      )}

      {pending && (
        <Modal title={pending.title} onClose={() => (pendingBusy ? undefined : setPending(null))}>
          <p className="text-sm text-slate-600 dark:text-slate-300">{pending.message}</p>
          <div className="mt-5 flex gap-2">
            <button
              onClick={() => setPending(null)}
              disabled={pendingBusy}
              className="flex-1 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              onClick={runPending}
              disabled={pendingBusy}
              className={`flex-1 rounded-lg px-4 py-2.5 text-sm font-semibold transition disabled:opacity-60 ${
                pending.danger
                  ? "bg-red-500 text-white hover:bg-red-400"
                  : "bg-emerald-500 text-slate-950 hover:bg-emerald-400"
              }`}
            >
              {pendingBusy ? "Please wait..." : pending.confirmLabel}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
