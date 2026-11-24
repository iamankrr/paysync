import { ChevronRight, Users } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getErrorMessage } from "../../api/client";
import { createGroupRequest, listGroupsRequest } from "../../api/groups";
import { Button } from "../../components/ui/Button";
import { ErrorBanner } from "../../components/ui/ErrorBanner";
import { Input } from "../../components/ui/Input";
import { ListSkeleton } from "../../components/ui/ListSkeleton";
import type { GroupSummary } from "../../types/group";
import { formatDate } from "../../utils/format";

const cardClass =
  "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900";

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
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Split Bills</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Create a group, add shared expenses and see who owes whom.
        </p>
      </div>

      <form onSubmit={handleCreate} className={`${cardClass} space-y-3`}>
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">Create a group</h2>
        <ErrorBanner message={formError} />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Input
              label="Group name"
              name="groupName"
              maxLength={50}
              placeholder="Goa Trip, Flat expenses, Office lunch..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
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
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">Your groups</h2>
        <div className="mt-3">
          {loading ? (
            <ListSkeleton rows={3} />
          ) : groups.length === 0 ? (
            <div className="flex flex-col items-center py-8 text-center">
              <Users className="h-10 w-10 text-slate-400" />
              <p className="mt-3 text-sm font-medium text-slate-900 dark:text-white">No groups yet</p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Create your first group above, then add friends by email or mobile number.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {groups.map((g) => (
                <Link key={g.id} to={`/groups/${g.id}`} className="flex items-center gap-3 py-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-100 text-navy dark:bg-brand-500/15 dark:text-brand-300">
                    <Users className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900 dark:text-white">{g.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {g.memberCount} {g.memberCount === 1 ? "member" : "members"} · created {formatDate(g.createdAt)}
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
