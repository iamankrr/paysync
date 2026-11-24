import { Bell } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useNotifications } from "../../hooks/useNotifications";
import { formatDateTime } from "../../utils/format";

export default function Notifications() {
  const { notifications, unreadCount, loading, markRead, markAllRead } = useNotifications();
  const navigate = useNavigate();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy dark:text-white">Notifications</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {unreadCount > 0 ? `${unreadCount} unread` : "You're all caught up"}
          </p>
        </div>
        {unreadCount > 0 && (
          <button onClick={() => void markAllRead()} className="text-sm font-semibold text-navy hover:underline dark:text-brand-300">
            Mark all as read
          </button>
        )}
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(0,48,135,0.04),0_6px_18px_rgba(0,48,135,0.05)] dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
        {loading ? (
          <p className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">Loading...</p>
        ) : notifications.length === 0 ? (
          <div className="px-5 py-14 text-center">
            <Bell className="mx-auto h-9 w-9 text-slate-300 dark:text-slate-600" />
            <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-300">No notifications yet</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Payments and requests will show up here.</p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {notifications.map((n) => (
              <li key={n.id}>
                <button
                  onClick={() => {
                    void markRead(n.id);
                    if (n.link) navigate(n.link);
                  }}
                  className={`flex w-full items-start gap-3 px-5 py-4 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/60 ${
                    n.readAt ? "" : "bg-brand-50/60 dark:bg-brand-500/5"
                  }`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-slate-900 dark:text-white">{n.title}</span>
                    <span className="block text-sm text-slate-600 dark:text-slate-300">{n.body}</span>
                    <span className="mt-0.5 block text-xs text-slate-400">{formatDateTime(n.createdAt)}</span>
                  </span>
                  {!n.readAt && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-brand-600" aria-label="Unread" />}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
