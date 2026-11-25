import { ChevronDown, LogOut, Menu, Moon, Settings, Sun, Wallet } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { useTheme } from "../../hooks/useTheme";
import { isGroupActive, isPathActive, visibleGroups } from "./navGroups";
import { NotificationBell } from "./NotificationBell";

interface NavbarProps {
  onMenuClick: () => void;
}

const tab =
  "relative flex h-16 items-center gap-1 whitespace-nowrap px-3 text-sm font-semibold transition-colors after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:transition-colors";
const tabIdle = "text-slate-600 after:bg-transparent hover:text-navy dark:text-slate-300 dark:hover:text-white";
const tabActive = "text-navy after:bg-brand-600 dark:text-white dark:after:bg-brand-400";

export function Navbar({ onMenuClick }: NavbarProps) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { pathname } = useLocation();
  const groups = visibleGroups(user?.role);
  const initial = user?.name?.charAt(0).toUpperCase() ?? "?";

  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);
  const leaveTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    function onDown(e: MouseEvent) {
      const t = e.target as Node;
      if (navRef.current && !navRef.current.contains(t)) setOpenMenu(null);
      if (accountRef.current && !accountRef.current.contains(t)) setAccountOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpenMenu(null);
        setAccountOpen(false);
      }
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-1">
          <button
            onClick={onMenuClick}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <Link to="/dashboard" className="flex items-center gap-2 lg:mr-6" aria-label="PaySync home">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy">
              <Wallet className="h-5 w-5 text-brand-400" />
            </span>
            <span className="text-lg font-bold tracking-tight text-navy dark:text-white">PaySync</span>
          </Link>

          <nav ref={navRef} className="hidden items-center lg:flex" aria-label="Main">
            {groups.map((g) =>
              g.path ? (
                <NavLink
                  key={g.label}
                  to={g.path}
                  onClick={() => setOpenMenu(null)}
                  className={`${tab} ${isPathActive(pathname, g.path) ? tabActive : tabIdle}`}
                >
                  {g.label}
                </NavLink>
              ) : (
                <div
                  key={g.label}
                  className="relative"
                  onMouseEnter={() => {
                    window.clearTimeout(leaveTimer.current);
                    setOpenMenu(g.label);
                  }}
                  onMouseLeave={() => {
                    leaveTimer.current = window.setTimeout(() => setOpenMenu(null), 120);
                  }}
                >
                  <button
                    onClick={() => setOpenMenu((m) => (m === g.label ? null : g.label))}
                    className={`${tab} ${isGroupActive(pathname, g) || openMenu === g.label ? tabActive : tabIdle}`}
                    aria-expanded={openMenu === g.label}
                    aria-haspopup="menu"
                  >
                    {g.label}
                    <ChevronDown className={`h-4 w-4 transition-transform ${openMenu === g.label ? "rotate-180" : ""}`} />
                  </button>

                  {openMenu === g.label && (
                    <div className="absolute left-0 top-full z-40 w-80 pt-0" role="menu">
                      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-[0_12px_40px_rgba(0,48,135,0.16)] dark:border-slate-700 dark:bg-slate-900">
                        {g.items?.map(({ label, path, icon: Icon, hint }) => (
                          <NavLink
                            key={path}
                            to={path}
                            role="menuitem"
                            onClick={() => setOpenMenu(null)}
                            className={({ isActive }) =>
                              `flex items-center gap-3 rounded-xl px-3 py-2.5 transition ${
                                isActive
                                  ? "bg-brand-100 dark:bg-brand-500/15"
                                  : "hover:bg-slate-50 dark:hover:bg-slate-800"
                              }`
                            }
                          >
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-navy dark:bg-brand-500/15 dark:text-brand-300">
                              <Icon className="h-[18px] w-[18px]" />
                            </span>
                            <span className="min-w-0">
                              <span className="block text-sm font-semibold text-slate-900 dark:text-white">{label}</span>
                              {hint && <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{hint}</span>}
                            </span>
                          </NavLink>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ),
            )}
          </nav>
        </div>

        <div className="flex items-center gap-1 sm:gap-2">
          <NotificationBell />
          <button
            onClick={toggleTheme}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Toggle theme"
          >
            {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>

          <div ref={accountRef} className="relative">
            <button
              onClick={() => setAccountOpen((o) => !o)}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-navy text-sm font-bold text-white ring-2 ring-brand-400/60 transition hover:ring-brand-400"
              aria-label="Account menu"
              aria-expanded={accountOpen}
            >
              {initial}
            </button>
            {accountOpen && (
              <div className="absolute right-0 top-full z-40 mt-2 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_12px_40px_rgba(0,48,135,0.16)] dark:border-slate-700 dark:bg-slate-900">
                <div className="border-b border-slate-200 px-4 py-3 dark:border-slate-800">
                  <p className="truncate text-sm font-bold text-navy dark:text-white">{user?.name}</p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">{user?.email}</p>
                </div>
                <div className="p-1.5">
                  <Link
                    to="/settings"
                    onClick={() => setAccountOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Settings className="h-[18px] w-[18px]" />
                    Profile &amp; Settings
                  </Link>
                  <button
                    onClick={logout}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <LogOut className="h-[18px] w-[18px]" />
                    Log out
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            onClick={logout}
            className="hidden items-center gap-2 whitespace-nowrap rounded-full border-2 border-navy px-4 py-1.5 text-sm font-semibold text-navy transition hover:bg-brand-50 dark:border-brand-400 dark:text-brand-300 dark:hover:bg-brand-500/10 xl:flex"
          >
            <LogOut className="h-4 w-4" />
            Log out
          </button>
        </div>
      </div>
    </header>
  );
}
