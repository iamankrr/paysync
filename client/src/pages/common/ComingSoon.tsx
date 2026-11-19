import { Construction } from "lucide-react";
import { useLocation } from "react-router-dom";
import { userNavItems } from "../../components/layout/navItems";

export default function ComingSoon() {
  const location = useLocation();
  const item = userNavItems.find((i) => i.path === location.pathname);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-500">
        <Construction className="h-7 w-7" />
      </div>
      <h1 className="mt-4 text-xl font-semibold text-slate-900 dark:text-white">
        {item?.label ?? "This page"}
      </h1>
      <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
        This feature is under development and will be built in an upcoming phase.
      </p>
    </div>
  );
}
