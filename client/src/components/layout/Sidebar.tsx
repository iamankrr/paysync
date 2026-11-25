import { Bell, Settings, Wallet, X } from "lucide-react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { visibleGroups } from "./navGroups";

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

const link = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
    isActive
      ? "bg-brand-100 text-navy dark:bg-brand-500/15 dark:text-brand-300"
      : "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
  }`;

// Ab sirf mobile/tablet ka drawer: desktop par top navigation hai
export function Sidebar({ open, onClose }: SidebarProps) {
  const { user } = useAuth();
  const groups = visibleGroups(user?.role);

  return (
    <div className="lg:hidden">
      {open && <div className="fixed inset-0 z-40 bg-slate-950/50" onClick={onClose} aria-hidden="true" />}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col border-r border-slate-200 bg-white transition-transform duration-200 dark:border-slate-800 dark:bg-slate-900 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
        aria-hidden={!open}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 px-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy">
              <Wallet className="h-5 w-5 text-brand-400" />
            </span>
            <span className="text-lg font-bold text-navy dark:text-white">PaySync</span>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto p-3">
          {groups.map((g) => (
            <div key={g.label}>
              {g.path ? (
                <NavLink to={g.path} onClick={onClose} className={link}>
                  {g.label}
                </NavLink>
              ) : (
                <>
                  <p className="mb-1 px-3 text-xs font-bold uppercase tracking-wider text-slate-400">{g.label}</p>
                  <div className="space-y-0.5">
                    {g.items?.map(({ label, path, icon: Icon }) => (
                      <NavLink key={path} to={path} onClick={onClose} className={link}>
                        <Icon className="h-[18px] w-[18px]" />
                        {label}
                      </NavLink>
                    ))}
                  </div>
                </>
              )}
            </div>
          ))}

          <div>
            <p className="mb-1 px-3 text-xs font-bold uppercase tracking-wider text-slate-400">Account</p>
            <div className="space-y-0.5">
              <NavLink to="/notifications" onClick={onClose} className={link}>
                <Bell className="h-[18px] w-[18px]" />
                Notifications
              </NavLink>
              <NavLink to="/settings" onClick={onClose} className={link}>
                <Settings className="h-[18px] w-[18px]" />
                Profile &amp; Settings
              </NavLink>
            </div>
          </div>
        </nav>

        <div className="border-t border-slate-200 p-4 text-xs text-slate-500 dark:border-slate-800">
          Demo app. All payments are simulated.
        </div>
      </aside>
    </div>
  );
}
