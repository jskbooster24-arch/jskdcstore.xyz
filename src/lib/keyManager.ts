// ============================================================
// API Base — all /api/* calls go through our own Cloudflare Worker,
// which proxies them to the Wispbyte backend (see worker.js).
// Forced to an explicit https:// origin (instead of a bare "") so a POST
// can never get silently downgraded to a GET by an http->https redirect.
// ============================================================
const API_BASE =
  typeof window !== "undefined"
    ? window.location.origin.replace(/^http:/, "https:")
    : "";

// ============================================================
// AUTH — username + password accounts (replaces raw license keys).
// The Bearer token is stored in localStorage and attached to every
// request below via authHeaders(), so billing/account-linking on the
// backend "just works" once the user is logged in.
// ============================================================
const TOKEN_STORAGE_KEY = "jsk_auth_token";

export function getToken(): string {
  try { return localStorage.getItem(TOKEN_STORAGE_KEY) ?? ""; } catch { return ""; }
}
export function setToken(token: string) {
  try { localStorage.setItem(TOKEN_STORAGE_KEY, token); } catch { /* ignore */ }
}
export function clearToken() {
  try { localStorage.removeItem(TOKEN_STORAGE_KEY); } catch { /* ignore */ }
}

function authHeaders(): HeadersInit {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export type Account = {
  id: string;
  username: string;
  credits: number;
  isAdmin: boolean;
  discordId?: string | null;
  googleId?: string | null;
  toolAccess: string[] | "all";
  createdAt: number;
};

export async function login(username: string, password: string): Promise<{ ok: boolean; token?: string; user?: Account; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json();
    if (data.ok && data.token) setToken(data.token);
    return data;
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}

export async function logout(): Promise<void> {
  try {
    await fetch(`${API_BASE}/api/auth/logout`, { method: "POST", headers: { ...authHeaders() } });
  } catch { /* ignore */ }
  clearToken();
}

export async function getMe(): Promise<{ ok: boolean; user?: Account; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/api/auth/me`, { headers: { ...authHeaders() } });
    return await res.json();
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}

export async function changeUsername(username: string): Promise<{ ok: boolean; username?: string; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/api/auth/change-username`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify({ username }),
    });
    return await res.json();
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}

export async function changePassword(oldPassword: string, newPassword: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/api/auth/change-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify({ oldPassword, newPassword }),
    });
    return await res.json();
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}

export function discordLoginUrl(): string {
  return `${API_BASE}/api/auth/discord/login`;
}
export function googleLoginUrl(): string {
  return `${API_BASE}/api/auth/google/login`;
}

// ============================================================
// OWNER — account + credit management (replaces the old key admin panel)
// ============================================================

export async function listUsers(adminPass: string): Promise<{ ok: boolean; users?: Account[]; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/api/owner/users`, { headers: { "X-API-Secret": adminPass, ...authHeaders() } });
    return await res.json();
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}

export async function createUser(
  adminPass: string,
  opts: { username?: string; password?: string; credits?: number; toolAccess?: string[] | "all" }
): Promise<{ ok: boolean; user?: Account; password?: string; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/api/owner/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-API-Secret": adminPass, ...authHeaders() },
      body: JSON.stringify(opts),
    });
    return await res.json();
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}

export async function patchUser(
  adminPass: string,
  userId: string,
  changes: { toolAccess?: string[] | "all"; isAdmin?: boolean; password?: string }
): Promise<{ ok: boolean; user?: Account; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/api/owner/users/${encodeURIComponent(userId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", "X-API-Secret": adminPass, ...authHeaders() },
      body: JSON.stringify(changes),
    });
    return await res.json();
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}

export async function deleteUser(adminPass: string, userId: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/api/owner/users/${encodeURIComponent(userId)}`, {
      method: "DELETE",
      headers: { "X-API-Secret": adminPass, ...authHeaders() },
    });
    return await res.json();
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}

export async function setUserCredits(
  adminPass: string,
  userId: string,
  amount: number,
  mode: "add" | "set"
): Promise<{ ok: boolean; credits?: number; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/api/owner/users/${encodeURIComponent(userId)}/credits`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-API-Secret": adminPass, ...authHeaders() },
      body: JSON.stringify({ amount, mode }),
    });
    return await res.json();
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}

export type CreditCosts = { join: number; boost: number; tokenCheck: number; online24h: number };

export async function getCreditCosts(adminPass: string): Promise<{ ok: boolean; costs?: CreditCosts; note?: string; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/api/owner/credit-costs`, { headers: { "X-API-Secret": adminPass, ...authHeaders() } });
    return await res.json();
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}

// ============================================================
// TOOLS — key/tool metadata (kept for labels used across the UI)
// ============================================================

export type ToolId = "mass-dm" | "token-checker" | "onliner" | "server-joiner" | "booster" | "admin";
export const TOOL_LABELS: Record<ToolId, string> = {
  "mass-dm":       "Mass DM Sender",
  "token-checker": "Token Checker",
  onliner:         "Discord Onliner",
  "server-joiner": "Server Joiner",
  booster:         "Profile Booster",
  admin:           "All Tools (Admin Key)",
};
export const TOOL_IDS: ToolId[] = ["mass-dm", "token-checker", "onliner", "server-joiner", "booster"];

export type LiveTokenInfo = {
  tid?: string;
  status: string;
  username?: string;
  userId?: string;
  avatar?: string;
  presence?: string;
  currentStatusText?: string;
  error?: string;
  tokenPreview?: string;
  startedAt?: number;
  settings?: Record<string, unknown>;
};

export async function botStartToken(
  key: string,
  token: string,
  settings: Record<string, unknown>
): Promise<{ ok: boolean; tid?: string; error?: string; credits?: number }> {
  try {
    const res = await fetch(`${API_BASE}/api/token/start`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify({ token, settings, keyRef: key, apiSecret: key }),
    });
    return await res.json();
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}

export async function botStopToken(
  key: string,
  token: string,
  tid?: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/api/token/stop`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify({
        keyRef: key,
        tokens: [token],
        tids: tid ? [tid] : [],
        apiSecret: key,
      }),
    });
    return await res.json();
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}

export async function updateTokenSettings(
  key: string,
  tid: string,
  settings: Record<string, unknown>
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/api/token/update-settings`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify({ tid, settings, keyRef: key, apiSecret: key }),
    });
    return await res.json();
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}

// Admin-only variants: the owner dashboard only ever has a tid (never the raw
// token), so these skip the `tokens` field entirely and target by tid.
export async function adminStopWorker(adminPass: string, tid: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/api/token/stop`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-API-Secret": adminPass, ...authHeaders() },
      body: JSON.stringify({ tids: [tid] }),
    });
    return await res.json();
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}

export async function adminRemoveWorker(adminPass: string, tid: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/api/token/remove`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-API-Secret": adminPass, ...authHeaders() },
      body: JSON.stringify({ tid }),
    });
    return await res.json();
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}

export async function removeToken(
  key: string,
  token: string,
  tid?: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/api/token/remove`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify({ keyRef: key, token, tid, apiSecret: key }),
    });
    return await res.json();
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}

export async function getMyTokens(key: string): Promise<{ ok: boolean; tokens?: LiveTokenInfo[]; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/api/my-tokens?apiSecret=${encodeURIComponent(key)}`, {
      headers: { ...authHeaders() },
    });
    return await res.json();
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}

export async function getBotStatus(adminPass: string): Promise<{ ok: boolean; tokens?: unknown[]; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/api/status`, {
      headers: { "X-API-Secret": adminPass, ...authHeaders() },
    });
    const data = await res.json();
    // Backend returns { ok, workers: [...] } — map it onto the `tokens` shape this app expects
    return { ok: data.ok, tokens: data.workers ?? data.tokens ?? [], error: data.error };
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}

export async function serverJoin(
  key: string,
  tokens: string[],
  inviteCode: string,
  delayMs = 1500
): Promise<{ ok: boolean; results?: unknown[]; summary?: unknown; error?: string; credits?: number }> {
  try {
    const res = await fetch(`${API_BASE}/api/server-join`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify({ key, tokens, inviteCode, delayMs, apiSecret: key }),
    });
    return await res.json();
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}

export async function serverLeave(
  key: string,
  tokens: string[],
  guildId: string,
  delayMs = 1000
): Promise<{ ok: boolean; results?: unknown[]; summary?: unknown; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/api/server-leave`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify({ key, tokens, guildId, delayMs, apiSecret: key }),
    });
    return await res.json();
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}

export async function boostTokens(
  key: string,
  tokens: string[],
  guildId: string,
  opts: {
    globalName?: string | null;
    nick?: string | null;
    bio?: string | null;
    avatarBase64?: string | null;
    bannerBase64?: string | null;
    delayMs?: number;
  }
): Promise<{ ok: boolean; results?: unknown[]; summary?: unknown; error?: string; credits?: number }> {
  try {
    const res = await fetch(`${API_BASE}/api/boost`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify({ key, tokens, guildId, ...opts, apiSecret: key }),
    });
    return await res.json();
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}

export async function checkTokens(
  tokens: string[],
  proxy = ""
): Promise<{ ok: boolean; results?: unknown[]; summary?: unknown; error?: string; credits?: number }> {
  try {
    const res = await fetch(`${API_BASE}/api/token/check`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify({ tokens, proxy }),
    });
    return await res.json();
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}

export async function createCreditOrder(
  amountUsd: number
): Promise<{ order_id?: string; payment_session_id?: string; mode?: string; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/api/create-credit-order`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify({ amountUsd }),
    });
    return await res.json();
  } catch (e) {
    return { error: String(e) };
  }
}

export type CreditOrderStatus = {
  status: "PAID" | "ACTIVE" | "EXPIRED" | "TERMINATED" | "FAILED" | "PENDING" | "UNKNOWN";
  order_id?: string;
  order_amount?: number;
  order_currency?: string;
  purpose?: "credits" | "product";
  creditsAdded?: number;
  newBalance?: number;
  error?: string;
};

export async function verifyCreditOrder(orderId: string): Promise<CreditOrderStatus> {
  try {
    const res = await fetch(`${API_BASE}/api/verify-credit-order?order_id=${encodeURIComponent(orderId)}`);
    return await res.json();
  } catch (e) {
    return { status: "UNKNOWN", error: String(e) };
  }
}

export async function chargeCredits(
  type: "join" | "boost" | "tokenCheck",
  count = 1
): Promise<{ ok: boolean; credits?: number; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/api/credits/charge`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify({ type, count }),
    });
    const data = await res.json();
    return { ok: res.ok && data.ok, credits: data.credits, error: data.error };
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}

export async function getJoinHistory(adminPass: string): Promise<{ ok: boolean; history?: unknown[]; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/api/joins/history`, {
      headers: { "X-API-Secret": adminPass, ...authHeaders() },
    });
    return await res.json();
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}

export type ActivityEntry = {
  ts: number;
  event: string;
  keyRef: string;
  label: string;
  ip: string;
  country: string;
  details: Record<string, unknown>;
};

export async function getActivity(
  adminPass: string,
  limit = 300
): Promise<{ ok: boolean; entries?: ActivityEntry[]; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/api/activity?limit=${limit}`, {
      headers: { "X-API-Secret": adminPass, ...authHeaders() },
    });
    return await res.json();
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}

export async function getMyActivity(limit = 100): Promise<{ ok: boolean; entries?: ActivityEntry[]; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/api/my-activity?limit=${limit}`, {
      headers: { ...authHeaders() },
    });
    return await res.json();
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}
