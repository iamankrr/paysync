import { Wallet, Menu, X } from "lucide-react";
import { useState, useEffect } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";

const FOOTER_COLUMNS: { title: string; links: { label: string; to: string }[] }[] = [
  {
    title: "Products",
    links: [
      { label: "Digital Wallet", to: "/#wallet" },
      { label: "Send Money", to: "/#send" },
      { label: "Split Bills", to: "/#split" },
      { label: "AI Assistant", to: "/#ai" },
    ],
  },
  {
    title: "Features",
    links: [
      { label: "Expense Tracking", to: "/#expenses" },
      { label: "Monthly Budgets", to: "/#expenses" },
      { label: "Security Checks", to: "/#security" },
      { label: "Mobile Sign-up (QR)", to: "/#get-app" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Get Started", to: "/signup" },
      { label: "Log In", to: "/login" },
      { label: "How it works", to: "/info/how-it-works" },
      { label: "FAQ", to: "/info/faq" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "About this project", to: "/info/about" },
      { label: "Terms", to: "/info/terms" },
      { label: "Privacy", to: "/info/privacy" },
      { label: "Simulation disclaimer", to: "/info/disclaimer" },
    ],
  },
];

export default function PublicLayout() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const { pathname, hash } = useLocation();
  const { user } = useAuth();

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Close menu on route change
  useEffect(() => {
    setIsMenuOpen(false);
  }, [pathname]);

  // Scroll to #section on the home page, otherwise to top on navigation
  useEffect(() => {
    if (hash) {
      const id = hash.slice(1);
      const t = window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
      return () => window.clearTimeout(t);
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);

  return (
    <div className="min-h-screen bg-white font-sans text-slate-900">
      {/* Navigation */}
      <nav
        className={`fixed top-0 z-50 w-full transition-all duration-300 ${
          isScrolled ? "bg-white shadow-md py-3" : "bg-white py-5"
        }`}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-10">
              <Link to="/" className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#003087]">
                  <Wallet className="h-5 w-5 text-[#5CC8F5]" />
                </div>
                <span className="text-2xl font-bold tracking-tight text-[#003087]">PaySync</span>
              </Link>

              {/* Desktop Nav */}
              <div className="hidden lg:flex items-center gap-8">
                <Link to="/#features" className="text-[15px] font-semibold text-slate-700 hover:text-[#0070E0]">
                  Features
                </Link>
                <Link to="/info/how-it-works" className="text-[15px] font-semibold text-slate-700 hover:text-[#0070E0]">
                  Resources
                </Link>
              </div>
            </div>

            <div className="flex items-center gap-4">
              {user ? (
                <Link
                  to="/dashboard"
                  className="rounded-full bg-[#003087] px-6 py-2 text-sm font-bold text-white transition hover:bg-[#002B80]"
                >
                  Go to Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="hidden sm:block rounded-full border-2 border-[#003087] px-6 py-1.5 text-sm font-bold text-[#003087] transition hover:bg-slate-50"
                  >
                    Log In
                  </Link>
                  <Link
                    to="/signup"
                    className="rounded-full bg-[#003087] px-6 py-2 text-sm font-bold text-white transition hover:bg-[#002B80]"
                  >
                    Sign Up
                  </Link>
                </>
              )}
              <button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                aria-label="Toggle menu"
                className="lg:hidden rounded-lg p-1 text-slate-600 hover:bg-slate-100"
              >
                {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className="lg:hidden absolute top-full left-0 w-full bg-white border-t border-slate-100 shadow-xl py-6 px-4">
            <div className="flex flex-col gap-6">
              <Link to="/#features" className="text-lg font-bold text-[#003087]">Features</Link>
              <Link to="/info/how-it-works" className="text-lg font-bold text-[#003087]">Resources</Link>
              <hr className="border-slate-100" />
              {user ? (
                <Link to="/dashboard" className="text-lg font-bold text-[#003087]">Go to Dashboard</Link>
              ) : (
                <Link to="/login" className="text-lg font-bold text-[#003087]">Log In</Link>
              )}
            </div>
          </div>
        )}
      </nav>

      <main className="pt-20">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-[#050505] pt-16 pb-8 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-10 mb-16">
            <div className="col-span-2 md:col-span-4 lg:col-span-1">
              <Link to="/" className="flex items-center gap-2 mb-6">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white">
                  <Wallet className="h-5 w-5 text-[#003087]" />
                </div>
                <span className="text-xl font-bold tracking-tight text-white">PaySync</span>
              </Link>
              <p className="text-slate-400 text-sm max-w-xs">
                A simulated wallet to send money, split bills and track your spending.
              </p>
            </div>
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.title}>
                <h4 className="font-bold mb-6 text-sm uppercase tracking-wider text-slate-500">{col.title}</h4>
                <ul className="space-y-4 text-[15px]">
                  {col.links.map((l) => (
                    <li key={l.label}>
                      <Link to={l.to} className="text-slate-300 hover:text-white transition">{l.label}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="pt-8 border-t border-slate-800 text-center text-xs text-slate-500">
            <p>Demo project. All payments are simulated.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
