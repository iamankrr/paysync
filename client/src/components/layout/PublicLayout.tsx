import { Wallet, Menu, X, ChevronDown } from "lucide-react";
import { useState, useEffect } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";

export default function PublicLayout() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Close menu on route change
  useEffect(() => {
    setIsMenuOpen(false);
  }, [pathname]);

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
                <div className="group relative">
                  <button className="flex items-center gap-1 text-[15px] font-semibold text-slate-700 hover:text-[#0070E0]">
                    Personal <ChevronDown className="h-4 w-4" />
                  </button>
                </div>
                <div className="group relative">
                  <button className="flex items-center gap-1 text-[15px] font-semibold text-slate-700 hover:text-[#0070E0]">
                    Business <ChevronDown className="h-4 w-4" />
                  </button>
                </div>
                <Link to="/features" className="text-[15px] font-semibold text-slate-700 hover:text-[#0070E0]">
                  Features
                </Link>
                <Link to="/resources" className="text-[15px] font-semibold text-slate-700 hover:text-[#0070E0]">
                  Resources
                </Link>
              </div>
            </div>

            <div className="flex items-center gap-4">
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
              <button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="lg:hidden rounded-lg p-1 text-slate-600 hover:bg-slate-100"
              >
                {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className="lg:hidden absolute top-full left-0 w-full bg-white border-t border-slate-100 shadow-xl py-6 px-4 animate-in fade-in slide-in-from-top-4 duration-200">
            <div className="flex flex-col gap-6">
              <Link to="/" className="text-lg font-bold text-[#003087]">Personal</Link>
              <Link to="/" className="text-lg font-bold text-[#003087]">Business</Link>
              <Link to="/features" className="text-lg font-bold text-[#003087]">Features</Link>
              <Link to="/resources" className="text-lg font-bold text-[#003087]">Resources</Link>
              <hr className="border-slate-100" />
              <Link to="/login" className="text-lg font-bold text-[#003087]">Log In</Link>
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
            <div className="col-span-2 lg:col-span-1">
              <Link to="/" className="flex items-center gap-2 mb-6">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white">
                  <Wallet className="h-5 w-5 text-[#003087]" />
                </div>
                <span className="text-xl font-bold tracking-tight text-white">PaySync</span>
              </Link>
              <p className="text-slate-400 text-sm max-w-xs">
                The smarter way to send, receive and manage your money worldwide. Premium fintech tools at your fingertips.
              </p>
            </div>
            <div>
              <h4 className="font-bold mb-6 text-sm uppercase tracking-wider text-slate-500">Products</h4>
              <ul className="space-y-4 text-[15px]">
                <li><Link to="/" className="text-slate-300 hover:text-white transition">Digital Wallet</Link></li>
                <li><Link to="/" className="text-slate-300 hover:text-white transition">Send Money</Link></li>
                <li><Link to="/" className="text-slate-300 hover:text-white transition">Request Money</Link></li>
                <li><Link to="/" className="text-slate-300 hover:text-white transition">Payment Links</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold mb-6 text-sm uppercase tracking-wider text-slate-500">Features</h4>
              <ul className="space-y-4 text-[15px]">
                <li><Link to="/" className="text-slate-300 hover:text-white transition">Expense Manager</Link></li>
                <li><Link to="/" className="text-slate-300 hover:text-white transition">Split Bills</Link></li>
                <li><Link to="/" className="text-slate-300 hover:text-white transition">AI Assistant</Link></li>
                <li><Link to="/" className="text-slate-300 hover:text-white transition">Analytics</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold mb-6 text-sm uppercase tracking-wider text-slate-500">Resources</h4>
              <ul className="space-y-4 text-[15px]">
                <li><Link to="/" className="text-slate-300 hover:text-white transition">Help Center</Link></li>
                <li><Link to="/" className="text-slate-300 hover:text-white transition">Security</Link></li>
                <li><Link to="/" className="text-slate-300 hover:text-white transition">Fees</Link></li>
                <li><Link to="/" className="text-slate-300 hover:text-white transition">Contact</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold mb-6 text-sm uppercase tracking-wider text-slate-500">Legal</h4>
              <ul className="space-y-4 text-[15px]">
                <li><Link to="/" className="text-slate-300 hover:text-white transition">Privacy Policy</Link></li>
                <li><Link to="/" className="text-slate-300 hover:text-white transition">Terms of Use</Link></li>
                <li><Link to="/" className="text-slate-300 hover:text-white transition">Cookies</Link></li>
                <li><Link to="/" className="text-slate-300 hover:text-white transition">Compliance</Link></li>
              </ul>
            </div>
          </div>

          <div className="pt-8 border-t border-slate-800 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-slate-500">
            <p>© {new Date().getFullYear()} PaySync Inc. All rights reserved.</p>
            <div className="flex gap-6">
              <Link to="/" className="hover:text-white">Accessibility</Link>
              <Link to="/" className="hover:text-white">About</Link>
              <Link to="/" className="hover:text-white">Jobs</Link>
              <Link to="/" className="hover:text-white">Blog</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
