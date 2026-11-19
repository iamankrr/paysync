import { LogOut } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";

export default function Dashboard() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-slate-950 p-6">
      <div className="mx-auto max-w-3xl rounded-2xl border border-slate-800 bg-slate-900 p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Hello, {user?.name} 👋</h1>
            <p className="mt-1 text-slate-400">{user?.email}</p>
            <span className="mt-4 inline-block rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400">
              Role: {user?.role}
            </span>
          </div>
          <button
            onClick={logout}
            className="flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-300 transition hover:bg-slate-800"
          >
            <LogOut className="h-4 w-4" />
            Log out
          </button>
        </div>
        <p className="mt-8 text-sm text-slate-500">Dashboard coming in Phase 3.</p>
      </div>
    </div>
  );
}