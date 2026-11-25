import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getErrorMessage } from "../../api/client";
import { createGroupRequest, listGroupsRequest } from "../../api/groups";
import { Button } from "../../components/ui/Button";
import { ErrorBanner } from "../../components/ui/ErrorBanner";
import { ListSkeleton } from "../../components/ui/ListSkeleton";
import type { GroupSummary } from "../../types/group";
import { formatDate } from "../../utils/format";

const cardClass = "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900";

export default function Groups() {
  const navigate = useNavigate();
  const [groups, setGroups] = useState<GroupSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [formError, setFormError] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    let cancelled = false;
    listGroupsRequest()
      .then((g) => {
        if (!cancelled) setGroups(g);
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
  }, []);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setFormError("");
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setFormError("Group name must be at least 2 characters");
      return;
    }
    setCreating(true);
    try {
      const group = await createGroupRequest(trimmed);
      navigate(`/groups/${group.id}`);
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900 dark:text-white">Split Bills</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Create a group, add shared expenses and see who owes whom.
        </p>
      </div>

      <form onSubmit={handleCreate} className={`${cardClass} space-y-3`}>
        <h2 className="text-base font-semibold text-navy-900 dark:text-white">Create a group</h2>
        <ErrorBanner message={formError} />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label htmlFor="groupName" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Group name
            </label>
            <input
              id="groupName"
              name="groupName"
              maxLength={50}
              placeholder="Goa Trip, Flat expenses, Office lunch..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition focus:border-primary-500 focus:ring-2 focus:ring-primary-500/30 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:placeholder-slate-500 dark:[color-scheme:dark]"
            />
          </div>
          <div className="sm:w-40">
            <Button type="submit" loading={creating}>
              Create group
            </Button>
          </div>
        </div>
      </form>

      <ErrorBanner message={error} />

      <div className={cardClass}>
        <h2 className="text-base font-semibold text-navy-900 dark:text-white">Your groups</h2>
        <div className="mt-3">
          {loading ? (
            <ListSkeleton rows={3} />
          ) : groups.length === 0 ? (
            <div className="flex flex-col items-center py-8 text-center">
              <svg className="h-10 w-10 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-6 0 2 2 0 016 0z" />
              </svg>
              <p className="mt-3 text-sm font-medium text-navy-900 dark:text-white">No groups yet</p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Create your first group above, then add friends by email or mobile number.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-zinc-800">
              {groups.map((g) => (
                <Link key={g.id} to={`/groups/${g.id}`} className="flex items-center gap-3 py-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-100 text-primary-600 dark:bg-primary-500/15 dark:text-primary-300">
                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-6 0 2 2 0 016 0z" />
                    </svg>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-navy-900 dark:text-white">{g.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {g.memberCount} {g.memberCount === 1 ? "member" : "members"} · created {formatDate(g.createdAt)}
                    </p>
                  </div>
                  <svg className="h-4 w-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}