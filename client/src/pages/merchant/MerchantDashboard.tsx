import { QrCode, Link2, CreditCard, TrendingUp, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getMyMerchantProfile, getMerchantStats } from "../../api/merchant";
import { getErrorMessage } from "../../api/client";
import { formatCurrency } from "../../utils/format";

const cardClass = "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900";

export default function MerchantDashboard() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<{ businessName: string; status: string } | null>(null);
  const [stats, setStats] = useState({
    activeQrCodes: 0,
    activePaymentLinks: 0,
    totalSettlements: 0,
    settledAmount: 0,
    totalVolume: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const [p, s] = await Promise.all([getMyMerchantProfile(), getMerchantStats()]);
        setProfile(p);
        setStats(s);
      } catch (err) {
        const msg = getErrorMessage(err);
        if (msg.includes("404") || msg.includes("not found")) {
          navigate("/merchant/onboarding");
        } else {
          setError(msg);
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [navigate]);

  const statCards = [
    {
      label: "Active QR Codes",
      value: stats.activeQrCodes,
      icon: QrCode,
      bg: "bg-emerald-100 dark:bg-emerald-900/30",
      fg: "text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "Active Payment Links",
      value: stats.activePaymentLinks,
      icon: Link2,
      bg: "bg-blue-100 dark:bg-blue-900/30",
      fg: "text-blue-600 dark:text-blue-400",
    },
    {
      label: "Total Settlements",
      value: stats.totalSettlements,
      icon: CreditCard,
      bg: "bg-purple-100 dark:bg-purple-900/30",
      fg: "text-purple-600 dark:text-purple-400",
    },
    {
      label: "Settled Amount",
      value: formatCurrency(stats.settledAmount),
      icon: TrendingUp,
      bg: "bg-orange-100 dark:bg-orange-900/30",
      fg: "text-orange-600 dark:text-orange-400",
    },
  ];

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-navy-900 dark:text-white">Merchant Dashboard</h1>
            <p className="mt-1 text-slate-600 dark:text-slate-400">Loading...</p>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900 animate-pulse"
            >
              <div className="h-4 bg-slate-200 rounded w-3/4 dark:bg-zinc-700" />
              <div className="mt-4 h-8 bg-slate-200 rounded w-1/2 dark:bg-zinc-700" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-700 dark:text-red-300">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900 dark:text-white">Merchant Dashboard</h1>
          <p className="mt-1 text-slate-600 dark:text-slate-400">
            Welcome back, {profile?.businessName} <span className="font-medium">({profile?.status})</span>
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => navigate("/merchant/qr-codes/new")}
            className="rounded-full bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700 flex items-center gap-2"
          >
            <Plus className="h-4 w-4" /> Create QR Code
          </button>
          <button
            onClick={() => navigate("/merchant/payment-links/new")}
            className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-700 flex items-center gap-2"
          >
            <Plus className="h-4 w-4" /> Create Payment Link
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {statCards.map(({ label, value, icon: Icon, bg, fg }) => (
          <div key={label} className={cardClass}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
                <p className="mt-1 text-2xl font-bold text-navy-900 dark:text-white">{value}</p>
              </div>
              <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${bg}`}>
                <Icon className={`h-6 w-6 ${fg}`} />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className={cardClass}>
          <h2 className="text-lg font-semibold text-navy-900 dark:text-white mb-4">Quick Actions</h2>
          <div className="space-y-3">
            <button
              onClick={() => navigate("/merchant/qr-codes/new")}
              className="w-full flex items-center gap-3 rounded-lg border border-slate-200 p-4 hover:bg-slate-50 dark:border-zinc-700 dark:hover:bg-zinc-800 transition"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-100 dark:bg-primary-500/15">
                <QrCode className="h-5 w-5 text-primary-600 dark:text-primary-300" />
              </div>
              <div>
                <p className="font-medium text-navy-900 dark:text-white">Create QR Code</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Generate a QR code for fixed or variable amount payments
                </p>
              </div>
            </button>
            <button
              onClick={() => navigate("/merchant/payment-links/new")}
              className="w-full flex items-center gap-3 rounded-lg border border-slate-200 p-4 hover:bg-slate-50 dark:border-zinc-700 dark:hover:bg-zinc-800 transition"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-100 dark:bg-primary-500/15">
                <Link2 className="h-5 w-5 text-primary-600 dark:text-primary-300" />
              </div>
              <div>
                <p className="font-medium text-navy-900 dark:text-white">Create Payment Link</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Send a payment link to customers via email, WhatsApp, or SMS
                </p>
              </div>
            </button>
            <button
              onClick={() => navigate("/merchant/settlements")}
              className="w-full flex items-center gap-3 rounded-lg border border-slate-200 p-4 hover:bg-slate-50 dark:border-zinc-700 dark:hover:bg-zinc-800 transition"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-100 dark:bg-purple-900/30">
                <CreditCard className="h-5 w-5 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <p className="font-medium text-navy-900 dark:text-white">View Settlements</p>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Track all your payouts and settlement history
                </p>
              </div>
            </button>
          </div>
        </div>

        <div className={cardClass}>
          <h2 className="text-lg font-semibold text-navy-900 dark:text-white mb-4">Business Profile</h2>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Status</span>
              <span
                className={`font-medium px-2 py-0.5 rounded-full text-xs ${
                  profile?.status === "ACTIVE"
                    ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                    : profile?.status === "PENDING_VERIFICATION"
                    ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                    : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                }`}
              >
                {profile?.status}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Total Volume</span>
              <span className="font-medium text-navy-900 dark:text-white">{formatCurrency(stats.totalVolume)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Settled Amount</span>
              <span className="font-medium text-emerald-600 dark:text-emerald-400">
                {formatCurrency(stats.settledAmount)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}