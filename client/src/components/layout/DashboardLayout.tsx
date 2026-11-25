import { useState } from "react";
import { Outlet } from "react-router-dom";
import { NotificationProvider } from "../../context/NotificationProvider";
import { Navbar } from "./Navbar";
import { Sidebar } from "./Sidebar";

export function DashboardLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <NotificationProvider>
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
        <Navbar onMenuClick={() => setDrawerOpen(true)} />
        <Sidebar open={drawerOpen} onClose={() => setDrawerOpen(false)} />
        <main className="mx-auto w-full max-w-7xl p-4 sm:p-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
    </NotificationProvider>
  );
}
