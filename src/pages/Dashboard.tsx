import { useEffect, useState, useCallback } from "react";
import { useLocation } from "wouter";
import {
  Wallet, User, Lock, Loader2, Check, AlertTriangle, Server,
  Wifi, MessageSquare, ShieldCheck, Zap, RefreshCw, ListTree, Globe2,
  LayoutDashboard, CreditCard, Settings as SettingsIcon, Sparkles,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import AppShell, { type ShellNavItem } from "@/components/AppShell";
import BuyCreditsModal from "@/components/BuyCreditsModal";
import { getMyTokens, getMyActivity, TOOL_IDS, TOOL_LABELS, type LiveTokenInfo, type ActivityEntry, type ToolId } from "@/lib/keyManager";

const TOOL_ICONS: Record<ToolId, React.ReactNode> = {
  "mass-dm": <MessageSquare size={14} />,
  "token-checker": <ShieldCheck size={14} />,
  onliner: <Wifi size={14} />,
  "server-joiner": <Server size={14} />,
  booster: <Zap size={14} />,
  admin: <ShieldCheck size={14} />,
};

const TOOL_ROUTES: Record<ToolId, string> = {
  "mass-dm": "/tools/mass-dm",
  "token-checker": "/tools/token-checker",
  onliner: "/tools/onliner",
  "server-joiner": "/tools/server-joiner",
  booster: "/tools/booster",
  admin: "/admin",
};

const ACTIVITY_LABELS: Record<string, { label: string; color: string }> = {
  login: { label: "Logged in", color: "#23d160" },
  login_failed: { label: "Login failed", color: "#ed4245" },
  token_start: { label: "Started an account", color: "#23d160" },
  token_stop: { label: "Stopped an account", color: "#f5a623" },
  token_remove: { label: "Removed an account", color: "#ed4245" },
  token_edit: { label: "Edited an account", color: "#b31aff" },
  server_join: { label: "Server join", color: "#3b82f6" },
  boost: { label: "Profile boost", color: "#b31aff" },
  tokenCheck: { label: "Token check", color: "#3b82f6" },
  credit_purchase: { label: "Bought credits", color: "#23d160" },
  auto_stop_no_credits: { label: "Auto-stopped (no credits)", color: "#ed4245" },
};

type Tab = "overview" | "settings";

export default function Dashboard() {
  const { user, loading, logout, changeUsername, changePassword } = useAuth();
  const [, navigate] = useLocation();
  const [tab, setTab] = useState<Tab>("overview");
  const [showBuyCredits, setShowBuyCredits] = useState(false);

  const [tokens, setTokens] = useState<LiveTokenInfo[]>([]);
  const [tokensLoading, setTokensLoading] = useState(false);

  const [activity, setActivity] = useState<ActivityEntry[]>([]);
  const [activityLoading, setActivityLoading] = useState(false);

  const [usernameInput, setUsernameInput] = useState("");
  const [usernameMsg, setUsernameMsg] = useState("");
  const [savingUsername, setSavingUsername] = useState(false);

  const [oldPass, setOldPass] = useState("");
  const [newPass1, setNewPass1] = useState("");
  const [newPass2, setNewPass2] = useState("");
  const [passMsg, setPassMsg] = useState("");
  const [savingPass, setSavingPass] = useState(false);

  const loadTokens = useCallback(async () => {
    if (!user) return;
    setTokensLoading(true);
    const res = await getMyTokens(user.id);
    if (res.ok && res.tokens) setTokens(res.tokens);
    setTokensLoading(false);
  }, [user]);

  const loadActivity = useCallback(async () => {
    setActivityLoading(true);
    const res = await getMyActivity(50);
    if (res.ok && res.entries) setActivity(res.entries);
    setActivityLoading(false);
  }, []);

  useEffect(() => {
    if (!loading && !user) navigate("/login");
  }, [loading, user, navigate]);

  useEffect(() => {
    if (user) {
      setUsernameInput(user.username);
      void loadTokens();
      void loadActivity();
    }
  }, [user, loadTokens, loadActivity]);

  if (loading || !user) {
    return <div className="min-h-screen flex items-center justify-center" style={{ background: "#0a0414" }}><Loader2 size={28} className="text-purple-400 animate-spin" /></div>;
  }

  const allowedTools: ToolId[] = user.isAdmin || user.toolAccess === "all" ? TOOL_IDS : (user.toolAccess as ToolId[]);

  const handleSaveUsername = async () => {
    if (!usernameInput.trim() || usernameInput.trim() === user.username) return;
    setSavingUsername(true); setUsernameMsg("");
    const res = await changeUsername(usernameInput.trim());
    setSavingUsername(false);
    setUsernameMsg(res.ok ? "Username updated!" : res.error || "Failed to update username");
  };

  const handleSavePassword = async () => {
    setPassMsg("");
    if (newPass1 !== newPass2) { setPassMsg("New passwords don't match."); return; }
    if (newPass1.length < 6) { setPassMsg("New password must be at least 6 characters."); return; }
    setSavingPass(true);
    const res = await changePassword(oldPass, newPass1);
    setSavingPass(false);
    if (res.ok) {
      setPassMsg("Password updated!");
      setOldPass(""); setNewPass1(""); setNewPass2("");
    } else {
      setPassMsg(res.error || "Failed to update password");
    }
  };

  const navItems: ShellNavItem[] = [
    { key: "overview", label: "Overview", icon: <LayoutDashboard size={16} />, onClick: () => setTab("overview"), active: tab === "overview" },
    { key: "buy", label: "Buy Credits", icon: <CreditCard size={16} />, onClick: () => setShowBuyCredits(true), active: false },
    { key: "settings", label: "Settings", icon: <SettingsIcon size={16} />, onClick: () => setTab("settings"), active: tab === "settings" },
  ];

  return (
    <>
      <AppShell
        brandLabel="JSK STORE"
        brandIcon={<Sparkles size={20} className="text-purple-400" />}
        pageTitle={tab === "overview" ? "Dashboard" : "Account Settings"}
        pageSubtitle={tab === "overview" ? `Welcome back, ${user.username}` : "Manage your username and password"}
        navItems={navItems}
        userBadge={{ label: user.username, sub: `${user.credits.toFixed(2)} credits` }}
        onLogout={() => void logout()}
        headerExtra={
          <button onClick={() => setShowBuyCredits(true)}
            className="hidden sm:flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold text-white gradient-purple glow-btn transition-all hover:scale-105">
            <CreditCard size={14} /> Buy Credits
          </button>
        }
      >
        {tab === "overview" ? (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <div className="xl:col-span-2 space-y-6">
              {/* Credit balance hero */}
              <div className="rounded-2xl p-6 flex items-center justify-between flex-wrap gap-4"
                style={{ background: "linear-gradient(135deg, rgba(179,26,255,0.15), rgba(245,166,35,0.08))", border: "1px solid rgba(179,26,255,0.25)" }}>
                <div>
                  <p className="text-gray-400 text-sm mb-1">Your balance</p>
                  <p className="text-4xl font-black text-white flex items-center gap-2">
                    <Wallet size={28} className="text-yellow-400" /> {user.credits.toFixed(2)}
                  </p>
                  <p className="text-gray-500 text-xs mt-1">$1 = 1 credit</p>
                </div>
                <button onClick={() => setShowBuyCredits(true)}
                  className="flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold text-white gradient-purple glow-btn transition-all hover:scale-105">
                  <CreditCard size={16} /> Top Up
                </button>
              </div>

              <div className="card-dark rounded-2xl p-5">
                <h2 className="text-white font-bold mb-3">Your Tools</h2>
                {allowedTools.length === 0 ? (
                  <p className="text-gray-500 text-sm">No tools enabled on your account yet. Contact the owner on Discord.</p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {allowedTools.map((tid) => (
                      <a key={tid} href={TOOL_ROUTES[tid]}
                        className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold text-gray-200 hover:text-white transition-colors"
                        style={{ background: "rgba(179,26,255,0.08)", border: "1px solid rgba(179,26,255,0.18)" }}>
                        {TOOL_ICONS[tid]} {TOOL_LABELS[tid]}
                      </a>
                    ))}
                  </div>
                )}
              </div>

              <div className="card-dark rounded-2xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-white font-bold flex items-center gap-2"><Server size={16} className="text-purple-400" /> Running Accounts</h2>
                  <button onClick={loadTokens} disabled={tokensLoading} className="text-gray-500 hover:text-white transition-colors">
                    <RefreshCw size={14} className={tokensLoading ? "animate-spin" : ""} />
                  </button>
                </div>
                {tokensLoading ? (
                  <div className="flex items-center justify-center py-8"><Loader2 size={20} className="text-purple-400 animate-spin" /></div>
                ) : tokens.length === 0 ? (
                  <p className="text-gray-500 text-sm">Nothing running right now. Start one from the Onliner tool.</p>
                ) : (
                  <div className="space-y-2">
                    {tokens.map((t, i) => (
                      <div key={i} className="flex items-center gap-3 p-3 rounded-xl" style={{ background: "rgba(179,26,255,0.05)" }}>
                        <span className="w-2 h-2 rounded-full shrink-0" style={{ background: t.status === "connected" ? "#23d160" : "#747f8d" }} />
                        <span className="text-sm text-white font-semibold truncate">{t.username ?? t.tokenPreview}</span>
                        <span className="text-xs text-gray-500 ml-auto">{t.status}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="card-dark rounded-2xl p-5 h-fit">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-white font-bold flex items-center gap-2"><ListTree size={16} className="text-purple-400" /> Recent Activity</h2>
                <button onClick={loadActivity} disabled={activityLoading} className="text-gray-500 hover:text-white transition-colors">
                  <RefreshCw size={14} className={activityLoading ? "animate-spin" : ""} />
                </button>
              </div>
              {activityLoading ? (
                <div className="flex items-center justify-center py-8"><Loader2 size={20} className="text-purple-400 animate-spin" /></div>
              ) : activity.length === 0 ? (
                <p className="text-gray-500 text-sm">No activity yet.</p>
              ) : (
                <div className="space-y-2 max-h-[32rem] overflow-y-auto">
                  {activity.map((e, i) => {
                    const meta = ACTIVITY_LABELS[e.event] ?? { label: e.event, color: "#747f8d" };
                    return (
                      <div key={i} className="flex items-center justify-between gap-2 text-xs py-1.5">
                        <span className="font-bold px-2 py-0.5 rounded-full shrink-0" style={{ background: meta.color + "22", color: meta.color }}>{meta.label}</span>
                        <span className="text-gray-600 flex items-center gap-1 shrink-0"><Globe2 size={10} /> {new Date(e.ts).toLocaleString()}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="max-w-lg space-y-6">
            <div className="card-dark rounded-2xl p-5 space-y-3">
              <h2 className="text-white font-bold flex items-center gap-2"><User size={15} className="text-purple-400" /> Username</h2>
              <input value={usernameInput} onChange={(e) => setUsernameInput(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl text-sm text-white placeholder-gray-600 outline-none"
                style={{ background: "rgba(179,26,255,0.07)", border: "1px solid rgba(179,26,255,0.2)" }} />
              {usernameMsg && (
                <p className={`text-xs flex items-center gap-1 ${usernameMsg.includes("updated") ? "text-green-400" : "text-red-400"}`}>
                  {usernameMsg.includes("updated") ? <Check size={12} /> : <AlertTriangle size={12} />} {usernameMsg}
                </p>
              )}
              <button onClick={handleSaveUsername} disabled={savingUsername || !usernameInput.trim() || usernameInput.trim() === user.username}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold text-white gradient-purple glow-btn transition-all hover:scale-105 disabled:opacity-40">
                {savingUsername ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />} Save Username
              </button>
            </div>

            <div className="card-dark rounded-2xl p-5 space-y-3">
              <h2 className="text-white font-bold flex items-center gap-2"><Lock size={15} className="text-purple-400" /> Change Password</h2>
              <input type="password" value={oldPass} onChange={(e) => setOldPass(e.target.value)} placeholder="Current password"
                className="w-full px-4 py-2.5 rounded-xl text-sm text-white placeholder-gray-600 outline-none"
                style={{ background: "rgba(179,26,255,0.07)", border: "1px solid rgba(179,26,255,0.2)" }} />
              <input type="password" value={newPass1} onChange={(e) => setNewPass1(e.target.value)} placeholder="New password"
                className="w-full px-4 py-2.5 rounded-xl text-sm text-white placeholder-gray-600 outline-none"
                style={{ background: "rgba(179,26,255,0.07)", border: "1px solid rgba(179,26,255,0.2)" }} />
              <input type="password" value={newPass2} onChange={(e) => setNewPass2(e.target.value)} placeholder="Confirm new password"
                className="w-full px-4 py-2.5 rounded-xl text-sm text-white placeholder-gray-600 outline-none"
                style={{ background: "rgba(179,26,255,0.07)", border: "1px solid rgba(179,26,255,0.2)" }} />
              {passMsg && (
                <p className={`text-xs flex items-center gap-1 ${passMsg.includes("updated") ? "text-green-400" : "text-red-400"}`}>
                  {passMsg.includes("updated") ? <Check size={12} /> : <AlertTriangle size={12} />} {passMsg}
                </p>
              )}
              <button onClick={handleSavePassword} disabled={savingPass || !oldPass || !newPass1 || !newPass2}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold text-white gradient-purple glow-btn transition-all hover:scale-105 disabled:opacity-40">
                {savingPass ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />} Update Password
              </button>
            </div>
          </div>
        )}
      </AppShell>

      {showBuyCredits && <BuyCreditsModal onClose={() => setShowBuyCredits(false)} />}
    </>
  );
}
