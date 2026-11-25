import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { NotificationProvider } from "../../context/NotificationProvider";
import { Footer } from "./Footer";
import { Navbar } from "./Navbar";
import { Sidebar } from "./Sidebar";
import { TopPromoBar } from "./TopPromoBar";

export function DashboardLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { pathname } = useLocation();
  // Home draws its own full-width two-column layout; other pages keep the centred container
  const fullBleed = pathname === "/dashboard";

  return (
    <NotificationProvider>
      <div className="flex min-h-screen flex-col bg-slate-50 dark:bg-slate-950">
        <TopPromoBar />
        <Navbar onMenuClick={() => setDrawerOpen(true)} />
        <Sidebar open={drawerOpen} onClose={() => setDrawerOpen(false)} />
        <main className={fullBleed ? "flex-1" : "mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:px-8 lg:py-8"}>
          <Outlet />
        </main>
        <Footer />
      </div>
    </NotificationProvider>
  );
}
