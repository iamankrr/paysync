import { useEffect, useState } from "react";
import { getAdminUsers, updateUserStatus } from "../../api/admin";
import type { AdminUser } from "../../api/admin";
import { getErrorMessage } from "../../api/client";
import { UserCheck, UserX, Loader2 } from "lucide-react";

export default function UserManagement() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const page = 1;

  useEffect(() => {
    load();
  }, [page]);

  const load = async () => {
    try {
      const data = await getAdminUsers(page);
      setUsers(data.items);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const toggleStatus = async (id: string, current: string) => {
    try {
      const status = current === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
      await updateUserStatus(id, status);
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  if (loading) return <div className="p-8 text-center"><Loader2 className="animate-spin mx-auto" /></div>;

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">User Management</h1>
      {error && <div className="text-red-500">{error}</div>}
      <div className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-700">
              <th className="p-4 text-left text-sm font-medium text-slate-500">Name</th>
              <th className="p-4 text-left text-sm font-medium text-slate-500">Email</th>
              <th className="p-4 text-left text-sm font-medium text-slate-500">Status</th>
              <th className="p-4 text-right text-sm font-medium text-slate-500">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id} className="border-b border-slate-100 dark:border-slate-800">
                <td className="p-4">{u.name}</td>
                <td className="p-4">{u.email}</td>
                <td className="p-4">
                  <span className={`px-2 py-1 rounded-full text-xs ${u.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>
                    {u.status}
                  </span>
                </td>
                <td className="p-4 text-right">
                  <button onClick={() => toggleStatus(u.id, u.status)} className="text-slate-500 hover:text-blue-600">
                    {u.status === 'ACTIVE' ? <UserX size={18} /> : <UserCheck size={18} />}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}