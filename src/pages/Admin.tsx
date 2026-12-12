import { useState, useEffect, useCallback } from "react";
import {
  Shield, Copy, Trash2, Plus, Eye, EyeOff,
  Check, Lock, RefreshCw, LogOut, Settings,
  Loader2, Server, Activity,
  Hash, CheckCircle, XCircle, AlertTriangle, User,
  StopCircle, ListTree, Globe2, Wallet, Users, Crown, Minus,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import {
  getBotStatus, getJoinHistory, adminStopWorker, adminRemoveWorker, getActivity,
  listUsers, createUser, patchUser, deleteUser, setUserCredits, getCreditCosts,
  TOOL_LABELS, TOOL_IDS,
  type ActivityEntry, type Account, type CreditCosts, type ToolId,
} from "@/lib/keyManager";

function avatarUrl(id: string, avatar: string | null) {
  if (!avatar) return `https://cdn.discordapp.com/embed/avatars/${Number(BigInt(id) % 6n)}.png`;
  return `https://cdn.discordapp.com/avatars/${id}/${avatar}.${avatar.startsWith("a_") ? "gif" : "png"}?size=64`;
}

type BotToken = {
  tid?: string;
  status: string; username?: string; userId?: string; avatar?: string;
  presence?: string; currentStatusText?: string; error?: string;
  tokenPreview?: string; startedAt?: number; keyRef?: string;
};

type JoinEntry = {
  invite: string; total: number; success: number; timestamp: number;
  results: { token: string; success: boolean; guild?: string; error?: string }[];
};

const STATUS_COLORS: Record<string, string> = {
  online: "#23d160", idle: "#f5a623", dnd: "#ed4245", invisible: "#747f8d", connected: "#23d160",
};

export default function Admin() {
  const { user, loading: authLoading, login, logout, changePassword } = useAuth();

  const [loginUser,  setLoginUser]  = useState("");
  const [loginPass,  setLoginPass]  = useState("");
  const [showPass,   setShowPass]   = useState(false);
  const [loginError, setLoginError] = useState("");
  const [loggingIn,  setLoggingIn]  = useState(false);

  const [activeTab, setActiveTab] = useState<"users" | "bot-status" | "join-history" | "activity" | "settings">("users");

  // Users & Credits
  const [accounts,     setAccounts]     = useState<Account[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [newUsername,  setNewUsername]  = useState("");
  const [newPassword,  setNewPassword]  = useState("");
  const [newCredits,   setNewCredits]   = useState("0");
  const [newAccess,    setNewAccess]    = useState<Set<ToolId>>(new Set(TOOL_IDS));
  const [creating,     setCreating]     = useState(false);
  const [createdReveal, setCreatedReveal] = useState<{ username: string; password: string } | null>(null);
  const [creditInputs,  setCreditInputs]  = useState<Record<string, string>>({});
  const [busyUserId,    setBusyUserId]    = useState<string | null>(null);

  // Bot server
  const [botBusyTid, setBotBusyTid] = useState<string | null>(null);
  const [botTokens,  setBotTokens]  = useState<BotToken[]>([]);
  const [botLoading, setBotLoading] = useState(false);

  // Join history
  const [joinHistory, setJoinHistory] = useState<JoinEntry[]>([]);
  const [joinLoading, setJoinLoading] = useState(false);

  // Activity log
  const [activityEntries, setActivityEntries] = useState<ActivityEntry[]>([]);
  const [activityLoading, setActivityLoading] = useState(false);

  // Settings
  const [oldPass, setOldPass] = useState("");
  const [newPass1, setNewPass1] = useState("");
  const [newPass2, setNewPass2] = useState("");
  const [passMsg, setPassMsg] = useState("");
  const [costs, setCosts] = useState<CreditCosts | null>(null);

  const loadUsers = useCallback(async () => {
    setUsersLoading(true);
    const res = await listUsers("");
    if (res.ok && res.users) setAccounts(res.users);
    setUsersLoading(false);
  }, []);

  const loadBotStatus = useCallback(async () => {
    setBotLoading(true);
    const res = await getBotStatus("");
    if (res.ok && res.tokens) setBotTokens(res.tokens as BotToken[]);
    setBotLoading(false);
  }, []);

  const loadJoinHistory = useCallback(async () => {
    setJoinLoading(true);
    const res = await getJoinHistory("");
    if (res.ok && res.history) setJoinHistory(res.history as JoinEntry[]);
    setJoinLoading(false);
  }, []);

  const loadActivity = useCallback(async () => {
    setActivityLoading(true);
    const res = await getActivity("", 400);
    if (res.ok && res.entries) setActivityEntries(res.entries);
    setActivityLoading(false);
  }, []);

  const loadCosts = useCallback(async () => {
    const res = await getCreditCosts("");
    if (res.ok && res.costs) setCosts(res.costs);
  }, []);

  const isOwner = !!user?.isAdmin;

  useEffect(() => {
    if (!isOwner) return;
    if (activeTab === "users")        void loadUsers();
    if (activeTab === "bot-status")   void loadBotStatus();
    if (activeTab === "join-history") void loadJoinHistory();
    if (activeTab === "activity")     void loadActivity();
    if (activeTab === "settings")     void loadCosts();
  }, [isOwner, activeTab, loadUsers, loadBotStatus, loadJoinHistory, loadActivity, loadCosts]);

  useEffect(() => {
    if (!isOwner || activeTab !== "bot-status") return;
    const id = setInterval(() => void loadBotStatus(), 10000);
    return () => clearInterval(id);
  }, [isOwner, activeTab, loadBotStatus]);

  const handleLogin = async () => {
    setLoggingIn(true); setLoginError("");
    const res = await login(loginUser.trim(), loginPass);
    setLoggingIn(false);
    if (!res.ok) setLoginError(res.error || "Wrong username or password.");
  };

  const handleCopy = (text: string) => navigator.clipboard.writeText(text);

  const handleCreateAccount = async () => {
    setCreating(true);
    const res = await createUser("", {
      username: newUsername.trim() || undefined,
      password: newPassword.trim() || undefined,
      credits: parseFloat(newCredits) || 0,
      toolAccess: newAccess.size === TOOL_IDS.length ? "all" : Array.from(newAccess),
    });
    setCreating(false);
    if (res.ok && res.user && res.password) {
      setCreatedReveal({ username: res.user.username, password: res.password });
      setAccounts((prev) => [res.user as Account, ...prev]);
      setNewUsername(""); setNewPassword(""); setNewCredits("0"); setNewAccess(new Set(TOOL_IDS));
    }
  };

  const handleCreditAction = async (uid: string, mode: "add" | "set") => {
    const raw = creditInputs[uid];
    const amount = parseFloat(raw);
    if (isNaN(amount)) return;
    setBusyUserId(uid);
    const res = await setUserCredits("", uid, amount, mode);
    if (res.ok && res.credits !== undefined) {
      setAccounts((prev) => prev.map((a) => (a.id === uid ? { ...a, credits: res.credits as number } : a)));
      setCreditInputs((prev) => ({ ...prev, [uid]: "" }));
    }
    setBusyUserId(null);
  };

  const toggleToolAccess = async (acct: Account, tool: ToolId) => {
    const current = acct.toolAccess === "all" ? [...TOOL_IDS] : [...acct.toolAccess];
    const idx = current.indexOf(tool);
    if (idx >= 0) current.splice(idx, 1); else current.push(tool);
    const nextAccess = current.length === TOOL_IDS.length ? "all" : current;
    setBusyUserId(acct.id);
    const res = await patchUser("", acct.id, { toolAccess: nextAccess });
    if (res.ok) setAccounts((prev) => prev.map((a) => (a.id === acct.id ? { ...a, toolAccess: nextAccess } : a)));
    setBusyUserId(null);
  };

  const toggleAdmin = async (acct: Account) => {
    setBusyUserId(acct.id);
    const res = await patchUser("", acct.id, { isAdmin: !acct.isAdmin });
    if (res.ok) setAccounts((prev) => prev.map((a) => (a.id === acct.id ? { ...a, isAdmin: !a.isAdmin } : a)));
    setBusyUserId(null);
  };

  const handleDeleteAccount = async (acct: Account) => {
    if (!confirm(`Delete the account "${acct.username}"? This can't be undone.`)) return;
    setBusyUserId(acct.id);
    const res = await deleteUser("", acct.id);
    if (res.ok) setAccounts((prev) => prev.filter((a) => a.id !== acct.id));
    setBusyUserId(null);
  };

  const handleBotStop = async (bt: BotToken) => {
    if (!bt.tid) return;
    setBotBusyTid(bt.tid);
    await adminStopWorker("", bt.tid);
    await loadBotStatus();
    setBotBusyTid(null);
  };

  const handleBotDelete = async (bt: BotToken) => {
    if (!bt.tid) return;
    if (!confirm(`Remove ${bt.username ?? "this account"} from the bot server completely?`)) return;
    setBotBusyTid(bt.tid);
    await adminRemoveWorker("", bt.tid);
    await loadBotStatus();
    setBotBusyTid(null);
  };

  const handleChangePassword = async () => {
    setPassMsg("");
    if (newPass1 !== newPass2) { setPassMsg("Passwords don't match."); return; }
    if (newPass1.length < 6) { setPassMsg("Password must be at least 6 characters."); return; }
    const res = await changePassword(oldPass, newPass1);
    if (res.ok) {
      setPassMsg("Password changed successfully!");
      setOldPass(""); setNewPass1(""); setNewPass2("");
    } else {
      setPassMsg(res.error || "Failed to change password.");
    }
  };

  // ── Loading ──────────────────────────────────────────────
  if (authLoading) {
    return <div className="pt-16 min-h-screen flex items-center justify-center"><Loader2 size={28} className="text-purple-400 animate-spin" /></div>;
  }

  // ── Not logged in ────────────────────────────────────────
  if (!user) {
    return (
      <div className="pt-16 min-h-screen flex items-center justify-center px-4">
        <div className="w-full max-w-sm">
          <div className="text-center mb-8">
            <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 gradient-purple">
              <Shield size={28} className="text-white" />
            </div>
            <h2 className="text-2xl font-black text-white mb-1">Owner Panel</h2>
            <p className="text-gray-400 text-sm">Sign in with your owner account to continue</p>
          </div>
          <div className="card-dark rounded-2xl p-6 space-y-4">
            <input value={loginUser} onChange={(e) => setLoginUser(e.target.value)}
              placeholder="Username (owner)"
              className="w-full px-4 py-3 rounded-xl text-sm text-white placeholder-gray-600 outline-none"
              style={{ background: "rgba(179,26,255,0.07)", border: "1px solid rgba(179,26,255,0.2)" }} />
            <div className="relative">
              <input type={showPass ? "text" : "password"} value={loginPass}
                onChange={(e) => setLoginPass(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleLogin()}
                placeholder="Password"
                className="w-full px-4 py-3 pr-12 rounded-xl text-sm text-white placeholder-gray-600 outline-none"
                style={{ background: "rgba(179,26,255,0.07)", border: `1px solid ${loginError ? "rgba(239,68,68,0.5)" : "rgba(179,26,255,0.2)"}` }} />
              <button type="button" onClick={() => setShowPass(!showPass)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300">
                {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {loginError && <p className="text-red-400 text-xs">{loginError}</p>}
            <button onClick={handleLogin} disabled={loggingIn || !loginUser || !loginPass}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold text-white gradient-purple glow-btn transition-all hover:scale-105 disabled:opacity-40">
              {loggingIn ? <Loader2 size={16} className="animate-spin" /> : <Lock size={16} />}
              {loggingIn ? "Verifying..." : "Login"}
            </button>
            <p className="text-center text-gray-600 text-xs">
              First time? Username is <code className="text-purple-300">owner</code>, password is your backend's <code className="text-purple-300">API_SECRET</code>.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ── Logged in, not an owner ──────────────────────────────
  if (!isOwner) {
    return (
      <div className="pt-16 min-h-screen flex items-center justify-center px-4 text-center">
        <div>
          <AlertTriangle size={40} className="text-yellow-400 mx-auto mb-3" />
          <h2 className="text-xl font-bold text-white mb-2">Not an Owner Account</h2>
          <p className="text-gray-400 text-sm mb-4">You're signed in as {user.username}, which doesn't have owner access.</p>
          <button onClick={() => void logout()} className="px-4 py-2 rounded-xl text-sm text-gray-300 hover:text-white"
            style={{ background: "rgba(255,255,255,0.06)" }}>Logout</button>
        </div>
      </div>
    );
  }

  // ── Owner panel ───────────────────────────────────────────
  return (
    <div className="pt-16 min-h-screen">
      <div className="hero-bg py-10 px-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-black text-white flex items-center gap-3">
              <Shield size={28} className="text-purple-400" /> Owner Panel
            </h1>
            <p className="text-gray-400 text-sm mt-1">Accounts, credits, bot server, and activity — all in one place</p>
          </div>
          <button onClick={() => void logout()}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm text-gray-400 hover:text-red-400 transition-colors"
            style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
            <LogOut size={14} /> Logout
          </button>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Tabs */}
        <div className="flex gap-1 flex-wrap mb-8 p-1 rounded-xl" style={{ background: "rgba(179,26,255,0.06)", border: "1px solid rgba(179,26,255,0.12)" }}>
          <button onClick={() => setActiveTab("users")}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${activeTab === "users" ? "gradient-purple text-white" : "text-gray-400 hover:text-white"}`}>
            <Users size={13} /> Users & Credits <span className="ml-1 text-xs opacity-60">({accounts.length})</span>
          </button>
          <button onClick={() => setActiveTab("bot-status")}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${activeTab === "bot-status" ? "gradient-purple text-white" : "text-gray-400 hover:text-white"}`}>
            <Server size={13} /> Bot Server
          </button>
          <button onClick={() => setActiveTab("join-history")}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${activeTab === "join-history" ? "gradient-purple text-white" : "text-gray-400 hover:text-white"}`}>
            <Activity size={13} /> Join History
          </button>
          <button onClick={() => setActiveTab("activity")}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${activeTab === "activity" ? "gradient-purple text-white" : "text-gray-400 hover:text-white"}`}>
            <ListTree size={13} /> Activity Log
          </button>
          <button onClick={() => setActiveTab("settings")}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${activeTab === "settings" ? "gradient-purple text-white" : "text-gray-400 hover:text-white"}`}>
            <Settings size={13} /> Settings
          </button>
        </div>

        {/* ── USERS & CREDITS ── */}
        {activeTab === "users" && (
          <div className="space-y-6">
            <div className="flex items-start justify-between flex-wrap gap-3">
              <div>
                <h2 className="text-xl font-bold text-white">Users & Credits</h2>
                <p className="text-gray-500 text-sm mt-0.5">$1 = 1 credit. Create accounts, grant tool access, and top up balances.</p>
              </div>
              <button onClick={loadUsers} disabled={usersLoading}
                className="p-2 rounded-xl text-gray-400 hover:text-white transition-colors"
                style={{ background: "rgba(179,26,255,0.08)", border: "1px solid rgba(179,26,255,0.15)" }}>
                <RefreshCw size={15} className={usersLoading ? "animate-spin" : ""} />
              </button>
            </div>

            {/* Create account */}
            <div className="card-dark rounded-2xl p-5 space-y-3" style={{ border: "1px solid rgba(179,26,255,0.2)" }}>
              <h3 className="text-white font-bold text-sm flex items-center gap-2"><Plus size={14} className="text-purple-400" /> Create New Account</h3>
              <div className="flex items-center gap-3 flex-wrap">
                <input value={newUsername} onChange={(e) => setNewUsername(e.target.value)}
                  placeholder="Username (blank = auto-generate)"
                  className="flex-1 min-w-[180px] px-3 py-2 rounded-xl text-sm text-white placeholder-gray-600 outline-none"
                  style={{ background: "rgba(179,26,255,0.07)", border: "1px solid rgba(179,26,255,0.2)" }} />
                <input value={newPassword} onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Password (blank = auto-generate)"
                  className="flex-1 min-w-[180px] px-3 py-2 rounded-xl text-sm text-white placeholder-gray-600 outline-none"
                  style={{ background: "rgba(179,26,255,0.07)", border: "1px solid rgba(179,26,255,0.2)" }} />
                <input value={newCredits} onChange={(e) => setNewCredits(e.target.value)} type="number" step="0.01"
                  placeholder="Starting credits"
                  className="w-36 px-3 py-2 rounded-xl text-sm text-white placeholder-gray-600 outline-none"
                  style={{ background: "rgba(179,26,255,0.07)", border: "1px solid rgba(179,26,255,0.2)" }} />
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs text-gray-500 mr-1">Tool access:</span>
                {TOOL_IDS.map((tid) => (
                  <button key={tid} type="button" onClick={() => {
                    setNewAccess((prev) => {
                      const next = new Set(prev);
                      if (next.has(tid)) next.delete(tid); else next.add(tid);
                      return next;
                    });
                  }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${newAccess.has(tid) ? "text-white gradient-purple" : "text-gray-400"}`}
                    style={!newAccess.has(tid) ? { background: "rgba(179,26,255,0.06)", border: "1px solid rgba(179,26,255,0.15)" } : {}}>
                    {TOOL_LABELS[tid]}
                  </button>
                ))}
              </div>
              <button onClick={handleCreateAccount} disabled={creating}
                className="flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-bold text-white gradient-purple glow-btn transition-all hover:scale-105 disabled:opacity-40">
                {creating ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
                {creating ? "Creating..." : "Create Account"}
              </button>

              {createdReveal && (
                <div className="rounded-xl p-4 mt-2 flex items-center justify-between flex-wrap gap-2" style={{ background: "rgba(34,197,94,0.08)", border: "1px solid rgba(34,197,94,0.25)" }}>
                  <div className="text-sm">
                    <p className="text-green-300 font-semibold">Account created — copy this now, the password won't be shown again:</p>
                    <p className="font-mono text-white mt-1">
                      {createdReveal.username} <span className="text-gray-500">/</span> {createdReveal.password}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleCopy(`${createdReveal.username} / ${createdReveal.password}`)}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-white gradient-purple"><Copy size={12} /> Copy</button>
                    <button onClick={() => setCreatedReveal(null)} className="px-3 py-1.5 rounded-lg text-xs text-gray-400 hover:text-white">Dismiss</button>
                  </div>
                </div>
              )}
            </div>

            {/* Account list */}
            <div className="space-y-3">
              {usersLoading && accounts.length === 0 ? (
                <div className="flex items-center justify-center py-12"><Loader2 size={24} className="text-purple-400 animate-spin" /></div>
              ) : accounts.length === 0 ? (
                <div className="text-center py-12">
                  <Users size={40} className="text-gray-700 mx-auto mb-3" />
                  <p className="text-gray-500">No accounts yet. Create one above.</p>
                </div>
              ) : (
                accounts.map((acct) => (
                  <div key={acct.id} className="card-dark rounded-2xl p-4 space-y-3" style={{ border: "1px solid rgba(179,26,255,0.15)" }}>
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-white font-bold truncate">{acct.username}</span>
                        {acct.isAdmin && <span className="flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full text-yellow-300" style={{ background: "rgba(245,166,35,0.12)" }}><Crown size={10} /> Owner</span>}
                        {acct.discordId && <span className="text-[11px] px-2 py-0.5 rounded-full text-[#5865F2]" style={{ background: "rgba(88,101,242,0.12)" }}>Discord</span>}
                        {acct.googleId && <span className="text-[11px] px-2 py-0.5 rounded-full text-blue-300" style={{ background: "rgba(66,133,244,0.12)" }}>Google</span>}
                        <span className="flex items-center gap-1 text-yellow-300 text-xs font-semibold"><Wallet size={11} /> {acct.credits.toFixed(2)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button onClick={() => toggleAdmin(acct)} disabled={busyUserId === acct.id}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-gray-300 hover:text-white disabled:opacity-40"
                          style={{ background: "rgba(245,166,35,0.1)", border: "1px solid rgba(245,166,35,0.25)" }}>
                          <Crown size={11} /> {acct.isAdmin ? "Remove Owner" : "Make Owner"}
                        </button>
                        <button onClick={() => handleDeleteAccount(acct)} disabled={busyUserId === acct.id}
                          className="p-1.5 text-gray-600 hover:text-red-400 transition-colors rounded-lg hover:bg-red-400/10">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs text-gray-500 mr-1">Access:</span>
                      {TOOL_IDS.map((tid) => {
                        const has = acct.toolAccess === "all" || acct.toolAccess.includes(tid);
                        return (
                          <button key={tid} onClick={() => toggleToolAccess(acct, tid)} disabled={busyUserId === acct.id}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors disabled:opacity-40 ${has ? "text-white gradient-purple" : "text-gray-500"}`}
                            style={!has ? { background: "rgba(179,26,255,0.05)", border: "1px solid rgba(179,26,255,0.12)" } : {}}>
                            {TOOL_LABELS[tid]}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-2">
                      <input value={creditInputs[acct.id] ?? ""} onChange={(e) => setCreditInputs((prev) => ({ ...prev, [acct.id]: e.target.value }))}
                        type="number" step="0.01" placeholder="Amount"
                        className="w-32 px-3 py-1.5 rounded-lg text-xs text-white placeholder-gray-600 outline-none"
                        style={{ background: "rgba(179,26,255,0.07)", border: "1px solid rgba(179,26,255,0.2)" }} />
                      <button onClick={() => handleCreditAction(acct.id, "add")} disabled={busyUserId === acct.id || !creditInputs[acct.id]}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-semibold text-green-300 disabled:opacity-40"
                        style={{ background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.25)" }}>
                        <Plus size={11} /> Add
                      </button>
                      <button onClick={() => handleCreditAction(acct.id, "set")} disabled={busyUserId === acct.id || !creditInputs[acct.id]}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-semibold text-gray-300 disabled:opacity-40"
                        style={{ background: "rgba(179,26,255,0.08)", border: "1px solid rgba(179,26,255,0.2)" }}>
                        <Minus size={11} /> Set Exact
                      </button>
                      {busyUserId === acct.id && <Loader2 size={13} className="text-purple-400 animate-spin" />}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* ── BOT SERVER STATUS ── */}
        {activeTab === "bot-status" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-white">Bot Server — Live Tokens</h2>
                <p className="text-gray-500 text-sm mt-0.5">All accounts currently running 24/7, across every user · auto-refreshes every 10s</p>
              </div>
              <button onClick={loadBotStatus} disabled={botLoading}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white"
                style={{ background: "rgba(179,26,255,0.12)", border: "1px solid rgba(179,26,255,0.2)" }}>
                <RefreshCw size={14} className={botLoading ? "animate-spin" : ""} /> Refresh
              </button>
            </div>
            {botLoading ? (
              <div className="flex items-center justify-center py-16"><Loader2 size={28} className="text-purple-400 animate-spin" /></div>
            ) : botTokens.length === 0 ? (
              <div className="text-center py-16">
                <Server size={44} className="text-gray-700 mx-auto mb-3" />
                <p className="text-gray-500 text-sm">No active tokens on bot server.</p>
                <p className="text-gray-600 text-xs mt-1">Nobody has started an onliner account yet.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {botTokens.map((bt, i) => (
                  <div key={i} className="card-dark rounded-2xl p-4"
                    style={{ border: `1px solid ${bt.status === "connected" ? "rgba(34,197,94,0.25)" : bt.status === "error" ? "rgba(239,68,68,0.25)" : "rgba(179,26,255,0.15)"}` }}>
                    <div className="flex items-center gap-3 mb-3">
                      {bt.avatar && bt.userId
                        ? <img src={avatarUrl(bt.userId, bt.avatar)} alt="" className="w-10 h-10 rounded-full object-cover" />
                        : <div className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold gradient-purple shrink-0 text-white">
                            {bt.username ? bt.username[0].toUpperCase() : "?"}
                          </div>}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          {bt.presence && <span className="w-2.5 h-2.5 rounded-full" style={{ background: STATUS_COLORS[bt.presence] ?? "#747f8d" }} />}
                          <span className="text-white font-semibold text-sm truncate">{bt.username ?? "Unknown"}</span>
                        </div>
                        <span className={`text-xs ${bt.status === "connected" ? "text-green-400" : bt.status === "error" ? "text-red-400" : "text-gray-500"}`}>
                          {bt.status === "connected" ? "24/7 Live" : bt.status}
                        </span>
                      </div>
                    </div>
                    {bt.currentStatusText && <p className="text-purple-300 text-xs truncate">{bt.currentStatusText}</p>}
                    {bt.error && <p className="text-red-400 text-xs truncate">{bt.error}</p>}
                    <p className="text-gray-700 text-xs font-mono mt-1 truncate">{bt.tokenPreview}</p>
                    {bt.keyRef && (
                      <p className="text-xs text-gray-600 mt-0.5 truncate">
                        Owner: <span className="text-purple-300 font-mono">
                          {accounts.find((a) => a.id.toLowerCase() === bt.keyRef?.toLowerCase())?.username ?? bt.keyRef}
                        </span>
                      </p>
                    )}
                    <div className="flex items-center gap-2 mt-3">
                      <button onClick={() => handleBotStop(bt)} disabled={botBusyTid === bt.tid || !bt.tid}
                        className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold text-gray-300 hover:text-white disabled:opacity-40 transition-colors"
                        style={{ background: "rgba(245,166,35,0.1)", border: "1px solid rgba(245,166,35,0.25)" }}>
                        {botBusyTid === bt.tid ? <Loader2 size={11} className="animate-spin" /> : <StopCircle size={11} />} Stop
                      </button>
                      <button onClick={() => handleBotDelete(bt)} disabled={botBusyTid === bt.tid || !bt.tid}
                        className="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold text-red-300 hover:text-white disabled:opacity-40 transition-colors"
                        style={{ background: "rgba(220,38,38,0.12)", border: "1px solid rgba(220,38,38,0.3)" }}>
                        <Trash2 size={11} /> Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── JOIN HISTORY ── */}
        {activeTab === "join-history" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-white">Server Join History</h2>
                <p className="text-gray-500 text-sm mt-0.5">Recent server join operations</p>
              </div>
              <button onClick={loadJoinHistory} disabled={joinLoading}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white"
                style={{ background: "rgba(179,26,255,0.12)", border: "1px solid rgba(179,26,255,0.2)" }}>
                <RefreshCw size={14} className={joinLoading ? "animate-spin" : ""} /> Refresh
              </button>
            </div>
            {joinLoading ? (
              <div className="flex items-center justify-center py-16"><Loader2 size={28} className="text-purple-400 animate-spin" /></div>
            ) : joinHistory.length === 0 ? (
              <div className="text-center py-16">
                <Hash size={44} className="text-gray-700 mx-auto mb-3" />
                <p className="text-gray-500 text-sm">No join history yet.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {[...joinHistory].reverse().map((entry, i) => (
                  <div key={i} className="card-dark rounded-2xl p-5" style={{ border: "1px solid rgba(179,26,255,0.15)" }}>
                    <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <Hash size={14} className="text-purple-400" />
                        <span className="text-white font-bold font-mono">{entry.invite}</span>
                      </div>
                      <div className="flex items-center gap-3 text-xs">
                        <span className="text-green-400 font-bold">{entry.success}/{entry.total} joined</span>
                        <span className="text-gray-500">{new Date(entry.timestamp).toLocaleString()}</span>
                      </div>
                    </div>
                    <div className="space-y-1.5 max-h-40 overflow-y-auto">
                      {entry.results?.map((r, j) => (
                        <div key={j} className="flex items-center gap-2 text-xs">
                          {r.success ? <CheckCircle size={12} className="text-green-400 shrink-0" /> : <XCircle size={12} className="text-red-400 shrink-0" />}
                          <span className="font-mono text-gray-500 truncate">{r.token}</span>
                          {r.success && r.guild && <span className="text-green-300 font-semibold shrink-0">{r.guild}</span>}
                          {!r.success && r.error && <span className="text-red-400 shrink-0">{r.error}</span>}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── ACTIVITY LOG ── */}
        {activeTab === "activity" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-white">Activity Log</h2>
                <p className="text-gray-500 text-sm mt-0.5">Every login, token start/stop, server join, boost and credit change — newest first</p>
              </div>
              <button onClick={loadActivity} disabled={activityLoading}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold text-white"
                style={{ background: "rgba(179,26,255,0.12)", border: "1px solid rgba(179,26,255,0.2)" }}>
                <RefreshCw size={14} className={activityLoading ? "animate-spin" : ""} /> Refresh
              </button>
            </div>
            {activityLoading ? (
              <div className="flex items-center justify-center py-16"><Loader2 size={28} className="text-purple-400 animate-spin" /></div>
            ) : activityEntries.length === 0 ? (
              <div className="text-center py-16">
                <ListTree size={44} className="text-gray-700 mx-auto mb-3" />
                <p className="text-gray-500 text-sm">No activity recorded yet.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {activityEntries.map((e, i) => (
                  <ActivityRow key={i} entry={e} />
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── SETTINGS ── */}
        {activeTab === "settings" && (
          <div className="max-w-lg space-y-6">
            <div>
              <h2 className="text-xl font-bold text-white mb-1">Settings</h2>
              <p className="text-gray-500 text-sm">Manage your owner password and view credit costs</p>
            </div>
            <div className="card-dark rounded-2xl p-6 space-y-4">
              <h3 className="text-white font-bold flex items-center gap-2"><Lock size={15} className="text-purple-400" /> Change Password</h3>
              <input type="password" value={oldPass} onChange={(e) => setOldPass(e.target.value)}
                placeholder="Current password"
                className="w-full px-4 py-3 rounded-xl text-sm text-white placeholder-gray-600 outline-none"
                style={{ background: "rgba(179,26,255,0.07)", border: "1px solid rgba(179,26,255,0.2)" }} />
              <input type="password" value={newPass1} onChange={(e) => setNewPass1(e.target.value)}
                placeholder="New password"
                className="w-full px-4 py-3 rounded-xl text-sm text-white placeholder-gray-600 outline-none"
                style={{ background: "rgba(179,26,255,0.07)", border: "1px solid rgba(179,26,255,0.2)" }} />
              <input type="password" value={newPass2} onChange={(e) => setNewPass2(e.target.value)}
                placeholder="Confirm new password"
                className="w-full px-4 py-3 rounded-xl text-sm text-white placeholder-gray-600 outline-none"
                style={{ background: "rgba(179,26,255,0.07)", border: "1px solid rgba(179,26,255,0.2)" }} />
              {passMsg && <p className={`text-sm ${passMsg.includes("success") ? "text-green-400" : "text-red-400"}`}>{passMsg}</p>}
              <button onClick={handleChangePassword}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white gradient-purple glow-btn transition-all hover:scale-105">
                <Check size={14} /> Update Password
              </button>
            </div>
            <div className="card-dark rounded-2xl p-5" style={{ border: "1px solid rgba(59,130,246,0.2)", background: "rgba(59,130,246,0.04)" }}>
              <h3 className="text-blue-300 font-bold text-sm mb-2 flex items-center gap-2"><Wallet size={14} /> Credit Costs</h3>
              {costs ? (
                <ul className="text-gray-400 text-xs space-y-1">
                  <li>Server join: <span className="text-white font-semibold">{costs.join}</span> credit each</li>
                  <li>Profile boost: <span className="text-white font-semibold">{costs.boost}</span> credit each</li>
                  <li>Token check: <span className="text-white font-semibold">{costs.tokenCheck}</span> credit each</li>
                  <li>Onliner (24h online): <span className="text-white font-semibold">{costs.online24h}</span> credit</li>
                </ul>
              ) : <Loader2 size={14} className="text-blue-400 animate-spin" />}
              <p className="text-gray-500 text-xs mt-3">
                To change these, edit <code className="text-purple-300">JOIN_CREDIT_COST</code> / <code className="text-purple-300">BOOST_CREDIT_COST</code> / <code className="text-purple-300">TOKENCHECK_CREDIT_COST</code> / <code className="text-purple-300">ONLINE24H_CREDIT_COST</code> in the backend <code className="text-purple-300">.env</code> and restart the server.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Activity Row Component ───────────────────────────────────────────────────

const ACTIVITY_LABELS: Record<string, { label: string; color: string }> = {
  login:              { label: "Logged in",        color: "#23d160" },
  login_failed:       { label: "Login failed",     color: "#ed4245" },
  token_start:        { label: "Started account",  color: "#23d160" },
  token_stop:         { label: "Stopped account",  color: "#f5a623" },
  token_remove:       { label: "Removed account",  color: "#ed4245" },
  token_edit:         { label: "Edited account",   color: "#b31aff" },
  server_join:        { label: "Server join",      color: "#3b82f6" },
  boost:              { label: "Profile boost",    color: "#b31aff" },
  tokenCheck:         { label: "Token check",      color: "#3b82f6" },
  credit_adjust:      { label: "Credits adjusted", color: "#f5a623" },
  account_created:    { label: "Account created",  color: "#23d160" },
  account_updated:    { label: "Account updated",  color: "#b31aff" },
  account_deleted:    { label: "Account deleted",  color: "#ed4245" },
  username_changed:   { label: "Username changed", color: "#b31aff" },
  password_changed:   { label: "Password changed", color: "#b31aff" },
  auto_stop_no_credits: { label: "Auto-stopped (no credits)", color: "#ed4245" },
};

function ActivityRow({ entry }: { entry: ActivityEntry }) {
  const meta = ACTIVITY_LABELS[entry.event] ?? { label: entry.event, color: "#747f8d" };
  const d = entry.details || {};
  const detailBits: string[] = [];
  if (typeof d.toolId === "string" && d.toolId) detailBits.push(`tool: ${d.toolId}`);
  if (typeof d.reason === "string" && d.reason) detailBits.push(`reason: ${d.reason}`);
  if (typeof d.tid === "string" && d.tid) detailBits.push(`tid: ${d.tid}`);
  if (typeof d.invite === "string" && d.invite) detailBits.push(`invite: ${d.invite}`);
  if (typeof d.guildId === "string" && d.guildId) detailBits.push(`guild: ${d.guildId}`);
  if (typeof d.total === "number") detailBits.push(`${d.success ?? 0}/${d.total} succeeded`);
  if (typeof d.count === "number") detailBits.push(`${d.count}x`);
  if (typeof d.charged === "number") detailBits.push(`-${d.charged.toFixed(2)} credits`);
  if (typeof d.amount === "number") detailBits.push(`${d.amount > 0 ? "+" : ""}${d.amount} (${d.mode})`);
  if (typeof d.newBalance === "number") detailBits.push(`balance: ${d.newBalance.toFixed(2)}`);
  if (Array.isArray(d.stopped)) detailBits.push(`${d.stopped.length} stopped`);
  if (typeof d.presence === "string" && d.presence) detailBits.push(`presence: ${d.presence}`);

  return (
    <div className="card-dark rounded-xl p-3 flex items-center gap-3 flex-wrap" style={{ border: "1px solid rgba(179,26,255,0.1)" }}>
      <span className="text-xs font-bold px-2 py-1 rounded-full shrink-0" style={{ background: meta.color + "22", color: meta.color }}>
        {meta.label}
      </span>
      <div className="flex-1 min-w-0 flex items-center gap-2 flex-wrap text-xs text-gray-400">
        {entry.label && <span className="text-purple-300 font-semibold flex items-center gap-1"><User size={10} /> {entry.label}</span>}
        {entry.keyRef && <span className="font-mono text-gray-600">{entry.keyRef}</span>}
        {detailBits.length > 0 && <span className="text-gray-500">· {detailBits.join(" · ")}</span>}
      </div>
      <div className="flex items-center gap-3 text-xs text-gray-500 shrink-0">
        <span className="flex items-center gap-1"><Globe2 size={11} /> {entry.country} · {entry.ip}</span>
        <span>{new Date(entry.ts).toLocaleString()}</span>
      </div>
    </div>
  );
}
