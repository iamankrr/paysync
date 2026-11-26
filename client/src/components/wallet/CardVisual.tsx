import { Snowflake, Wifi } from "lucide-react";
import type { CardSecrets, VirtualCard } from "../../types/cards";

interface Props {
  card: VirtualCard;
  secrets: CardSecrets | null;
}

export function CardVisual({ card, secrets }: Props) {
  const frozen = card.status === "FROZEN";
  const number = secrets ? secrets.number : card.maskedNumber;

  return (
    <div
      className={`relative aspect-[1.586/1] w-full max-w-sm overflow-hidden rounded-2xl bg-gradient-to-br from-navy via-brand-700 to-brand-500 p-5 text-white shadow-[0_10px_30px_rgba(0,48,135,0.35)] transition ${
        frozen ? "grayscale" : ""
      }`}
      role="img"
      aria-label={`PaySync demo card ending ${card.last4}, ${frozen ? "frozen" : "active"}`}
    >
      <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-white/10" />
      <div className="pointer-events-none absolute -bottom-16 -left-8 h-52 w-52 rounded-full bg-white/5" />

      <div className="relative flex items-start justify-between">
        <span className="text-lg font-bold tracking-tight">PaySync</span>
        <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">Demo card</span>
      </div>

      <div className="relative mt-5 flex items-center gap-3">
        <span className="h-8 w-11 rounded-md bg-gradient-to-br from-amber-200 to-amber-400" />
        <Wifi className="h-6 w-6 rotate-90 text-white/80" aria-hidden />
      </div>

      <p className="relative mt-4 font-mono text-[1.15rem] tracking-[0.12em] tabular-nums sm:text-xl">{number}</p>

      <div className="relative mt-4 flex items-end justify-between text-xs">
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-wider text-white/70">Card holder</p>
          <p className="truncate font-semibold tracking-wide">{card.holderName}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider text-white/70">Expires</p>
          <p className="font-semibold tabular-nums">{secrets ? secrets.expiry : card.expiry}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wider text-white/70">CVV</p>
          <p className="font-semibold tabular-nums">{secrets ? secrets.cvv : "•••"}</p>
        </div>
      </div>

      {frozen && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-900/55 backdrop-blur-[1px]">
          <span className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-bold text-slate-900">
            <Snowflake className="h-4 w-4 text-brand-600" aria-hidden /> Card frozen
          </span>
        </div>
      )}
    </div>
  );
}
