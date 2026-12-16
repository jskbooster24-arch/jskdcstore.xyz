import { useState, type ReactNode } from "react";
import { Link } from "wouter";
import { Menu, X, LogOut, Wallet, Shield } from "lucide-react";

export type ShellNavItem = {
  key: string;
  label: string;
  icon: ReactNode;
  onClick: () => void;
  active: boolean;
  badge?: string | number;
};

type Props = {
  brandLabel: string;
  brandIcon: ReactNode;
  pageTitle: string;
  pageSubtitle?: string;
  navItems: ShellNavItem[];
  footerItems?: ShellNavItem[];
  userBadge: { label: string; sub?: string };
  onLogout: () => void;
  headerExtra?: ReactNode;
  children: ReactNode;
};

export default function AppShell({
  brandLabel, brandIcon, pageTitle, pageSubtitle, navItems, footerItems, userBadge, onLogout, headerExtra, children,
}: Props) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const SidebarContent = (
    <div className="flex flex-col h-full">
      <Link href="/" className="flex items-center gap-2 px-5 py-6">
        {brandIcon}
        <span className="text-lg font-black text-white tracking-tight">{brandLabel}</span>
      </Link>

      <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => (
          <button key={item.key} onClick={() => { item.onClick(); setMobileOpen(false); }}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${
              item.active ? "text-white gradient-purple" : "text-gray-400 hover:text-white hover:bg-white/5"
            }`}>
            {item.icon}
            <span className="flex-1 text-left">{item.label}</span>
            {item.badge !== undefined && (
              <span className="text-[10px] px-1.5 py-0.5 rounded-full opacity-70" style={{ background: "rgba(255,255,255,0.12)" }}>
                {item.badge}
              </span>
            )}
          </button>
        ))}
      </nav>

      {footerItems && footerItems.length > 0 && (
        <div className="px-3 py-2 space-y-1 border-t" style={{ borderColor: "rgba(179,26,255,0.1)" }}>
          {footerItems.map((item) => (
            <button key={item.key} onClick={() => { item.onClick(); setMobileOpen(false); }}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-gray-400 hover:text-white hover:bg-white/5 transition-all">
              {item.icon}
              <span className="flex-1 text-left">{item.label}</span>
            </button>
          ))}
        </div>
      )}

      <div className="px-3 pb-4 pt-2 border-t" style={{ borderColor: "rgba(179,26,255,0.1)" }}>
        <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl mb-1.5" style={{ background: "rgba(179,26,255,0.06)" }}>
          <div className="w-7 h-7 rounded-full gradient-purple flex items-center justify-center text-[11px] font-bold text-white shrink-0">
            {userBadge.label[0]?.toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-sm text-white font-semibold truncate">{userBadge.label}</p>
            {userBadge.sub && <p className="text-xs text-yellow-300 truncate flex items-center gap-1"><Wallet size={10} /> {userBadge.sub}</p>}
          </div>
        </div>
        <button onClick={onLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-gray-400 hover:text-red-400 hover:bg-red-400/5 transition-all">
          <LogOut size={16} /> Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex" style={{ background: "#0a0414" }}>
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col w-64 shrink-0 fixed inset-y-0 left-0" style={{ background: "#0d0620", borderRight: "1px solid rgba(179,26,255,0.12)" }}>
        {SidebarContent}
      </aside>

      {/* Mobile sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0" style={{ background: "rgba(0,0,0,0.6)" }} onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72" style={{ background: "#0d0620" }}>
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 lg:ml-64 min-w-0">
        <div className="sticky top-0 z-30 flex items-center justify-between gap-3 px-4 sm:px-8 py-4"
          style={{ background: "rgba(10,4,20,0.85)", backdropFilter: "blur(10px)", borderBottom: "1px solid rgba(179,26,255,0.1)" }}>
          <div className="flex items-center gap-3 min-w-0">
            <button onClick={() => setMobileOpen(true)} className="lg:hidden text-gray-400 hover:text-white shrink-0">
              <Menu size={22} />
            </button>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-bold text-white truncate">{pageTitle}</h1>
              {pageSubtitle && <p className="text-xs text-gray-500 truncate hidden sm:block">{pageSubtitle}</p>}
            </div>
          </div>
          {headerExtra}
        </div>

        <div className="p-4 sm:p-8">{children}</div>
      </div>
    </div>
  );
}

export function MobileCloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} className="lg:hidden absolute top-4 right-4 text-gray-400">
      <X size={20} />
    </button>
  );
}

export const ShellBrandIcon = <Shield size={22} className="text-purple-400" />;
