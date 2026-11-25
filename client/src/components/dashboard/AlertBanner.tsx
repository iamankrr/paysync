import { ArrowRight, TriangleAlert } from "lucide-react";
import { Link } from "react-router-dom";

interface Props {
  title: string;
  message: string;
  to: string;
}

export function AlertBanner({ title, message, to }: Props) {
  return (
    <Link
      to={to}
      className="block bg-[#FFB547] text-slate-900 transition hover:bg-[#f5a933] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-slate-900"
    >
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <TriangleAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="text-base font-bold leading-tight">{title}</p>
          <p className="text-sm">{message}</p>
        </div>
        <ArrowRight className="h-5 w-5 shrink-0" aria-hidden="true" />
      </div>
    </Link>
  );
}
