import type { ReactNode } from "react";

type Props = { children: ReactNode; size?: "md" | "lg"; className?: string };

/** Pure CSS phone frame. Reused by every mockup on the public homepage. */
export default function PhoneFrame({ children, size = "md", className = "" }: Props) {
  const dims = size === "lg" ? "w-[280px] h-[560px] sm:w-[300px] sm:h-[600px]" : "w-[250px] h-[500px] sm:w-[270px] sm:h-[540px]";
  return (
    <div
      className={`relative shrink-0 ${dims} rounded-[2.5rem] border-[10px] border-slate-900 bg-slate-900 shadow-[0_30px_60px_-15px_rgba(0,20,80,0.45)] ${className}`}
      aria-hidden="true"
    >
      <div className="absolute left-1/2 top-0 z-20 h-5 w-24 -translate-x-1/2 rounded-b-2xl bg-slate-900" />
      <div className="relative h-full w-full overflow-hidden rounded-[1.9rem] bg-slate-50 text-slate-900">{children}</div>
    </div>
  );
}
