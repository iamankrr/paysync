import { ArrowDownLeft, Bell, CheckCircle2, HandCoins, XCircle, type LucideIcon } from "lucide-react";
import { CalendarClock, ShieldAlert } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useNotifications } from "../../hooks/useNotifications";
import type { NotificationType } from "../../types/notifications";

const icons: Record<NotificationType, { icon: LucideIcon; tone: string }> = {
  MONEY_RECEIVED: { icon: ArrowDownLeft, tone: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400" },
  PAYMENT_REQUEST_RECEIVED: { icon: HandCoins, tone: "bg-brand-100 text-navy dark:bg-brand-500/15 dark:text-brand-300" },
  PAYMENT_REQUEST_PAID: { icon: CheckCircle2, tone: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400" },
  PAYMENT_REQUEST_DECLINED: { icon: XCircle, tone: "bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400" },
  PAYMENT_REQUEST_CANCELLED: { icon: XCircle, tone: "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400" },
  SECURITY_ALERT: { icon: ShieldAlert, tone: "bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400" },
  SCHEDULED_PAYMENT: { icon: CalendarClock, tone: "bg-brand-100 text-navy dark:bg-brand-500/15 dark:text-brand-300" },
};

function timeAgo(iso: string): string {
  const s = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

export function NotificationBell() {
  const { notifications, unreadCount, loading, markRead, markAllRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="sm:relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative rounded-full p-2 text-white/90 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
        aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"}
        aria-expanded={open}
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute right-0.5 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-[#142C8E] dark:ring-[#0A1A5C]">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-x-3 top-16 z-50 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_12px_40px_rgba(0,48,135,0.18)] dark:border-slate-700 dark:bg-slate-900 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
            <h2 className="text-sm font-bold text-navy dark:text-white">Notifications</h2>
            {unreadCount > 0 && (
              <button onClick={() => void markAllRead()} className="text-xs font-semibold text-brand-700 hover:underline dark:text-brand-300">
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-[70vh] overflow-y-auto sm:max-h-96">
            {loading ? (
              <p className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">Loading...</p>
            ) : notifications.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <Bell className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600" />
                <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-300">You're all caught up</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">New payments and requests will show up here.</p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {notifications.map((n) => {
                  const { icon: Icon, tone } = icons[n.type];
                  return (
                    <li key={n.id}>
                      <button
                        onClick={() => {
                          void markRead(n.id);
                          setOpen(false);
                          if (n.link) navigate(n.link);
                        }}
                        className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/60 ${
                          n.readAt ? "" : "bg-brand-50/60 dark:bg-brand-500/5"
                        }`}
                      >
                        <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tone}`}>
                          <Icon className="h-[18px] w-[18px]" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold text-slate-900 dark:text-white">{n.title}</span>
                          <span className="block text-sm text-slate-600 dark:text-slate-300">{n.body}</span>
                          <span className="mt-0.5 block text-xs text-slate-400">{timeAgo(n.createdAt)}</span>
                        </span>
                        {!n.readAt && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-brand-600" aria-label="Unread" />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
