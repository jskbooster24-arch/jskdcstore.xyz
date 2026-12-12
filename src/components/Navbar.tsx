import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Menu, X, User, Wallet } from "lucide-react";
import { useCurrency } from "@/lib/currency";
import { useAuth } from "@/lib/auth";

const navLinks = [
  { label: "Home", href: "/" },
  { label: "Products", href: "/products" },
  { label: "Tools", href: "/tools" },
  { label: "Contact", href: "/contact" },
];

function CurrencyToggle() {
  const { currency, setCurrency } = useCurrency();
  return (
    <div className="flex items-center rounded-lg overflow-hidden text-xs font-bold"
      style={{ background: "rgba(179,26,255,0.1)", border: "1px solid rgba(179,26,255,0.3)" }}>
      <button onClick={() => setCurrency("USD")}
        className={`px-3 py-1.5 transition-colors ${currency === "USD" ? "gradient-purple text-white" : "text-gray-400 hover:text-white"}`}>
        USD
      </button>
      <button onClick={() => setCurrency("INR")}
        className={`px-3 py-1.5 transition-colors ${currency === "INR" ? "gradient-purple text-white" : "text-gray-400 hover:text-white"}`}>
        INR
      </button>
    </div>
  );
}

function AccountButton({ className = "" }: { className?: string }) {
  const { user } = useAuth();
  if (user) {
    return (
      <Link href="/dashboard"
        className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold text-white transition-all ${className}`}
        style={{ background: "rgba(34,197,94,0.12)", border: "1px solid rgba(34,197,94,0.3)" }}>
        <User size={14} className="text-green-400" />
        <span className="truncate max-w-[100px]">{user.username}</span>
        <span className="flex items-center gap-1 text-yellow-300 text-xs"><Wallet size={11} />{user.credits.toFixed(2)}</span>
      </Link>
    );
  }
  return (
    <Link href="/login"
      className={`px-5 py-2 rounded-xl text-sm font-bold text-white gradient-purple glow-btn transition-all hover:scale-105 ${className}`}>
      Login
    </Link>
  );
}

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [location] = useLocation();

  return (
    <nav className="fixed top-0 left-0 right-0 z-50" style={{ background: "rgba(8, 0, 20, 0.9)", backdropFilter: "blur(20px)", borderBottom: "1px solid rgba(179, 26, 255, 0.2)" }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link href="/" className="flex items-center gap-3 group">
            <img src="/logo.webp" alt="JSK Store" className="w-10 h-10 rounded-full object-cover group-hover:scale-110 transition-transform duration-200" />
            <span className="text-xl font-black tracking-wider gradient-text hidden sm:block">JSK STORE</span>
          </Link>

          <div className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => (
              <Link key={link.href} href={link.href}
                className={`px-4 py-2 rounded-lg text-sm font-semibold tracking-wide transition-all ${
                  location === link.href ? "gradient-purple text-white" : "text-gray-300 hover:text-white hover:bg-purple-900/30"
                }`}>
                {link.label}
              </Link>
            ))}
            <div className="ml-3"><CurrencyToggle /></div>
            <a href="https://discord.gg/udHrZrp6Rw" target="_blank" rel="noreferrer"
              className="ml-2 px-5 py-2 rounded-xl text-sm font-bold text-white gradient-purple glow-btn transition-all hover:scale-105">
              Join Discord
            </a>
            <AccountButton className="ml-2" />
          </div>

          <button className="md:hidden text-gray-300 hover:text-white p-2" onClick={() => setOpen(!open)}>
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="md:hidden px-4 pb-4 space-y-1" style={{ background: "rgba(8, 0, 20, 0.98)" }}>
          {navLinks.map((link) => (
            <Link key={link.href} href={link.href} onClick={() => setOpen(false)}
              className={`block px-4 py-3 rounded-lg text-sm font-semibold transition-all ${
                location === link.href ? "gradient-purple text-white" : "text-gray-300 hover:text-white hover:bg-purple-900/30"
              }`}>
              {link.label}
            </Link>
          ))}
          <div className="px-4 py-2 flex items-center justify-between">
            <span className="text-xs text-gray-400 uppercase tracking-wider">Currency</span>
            <CurrencyToggle />
          </div>
          <a href="https://discord.gg/udHrZrp6Rw" target="_blank" rel="noreferrer"
            className="block px-4 py-3 rounded-xl text-sm font-bold text-white text-center gradient-purple">
            Join Discord
          </a>
          <div className="px-1 pt-1"><AccountButton className="w-full justify-center" /></div>
        </div>
      )}
    </nav>
  );
}
