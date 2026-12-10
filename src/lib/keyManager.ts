// ============================================================
// API Base — all /api/* calls go through our own Cloudflare Worker,
// which proxies them to the Wispbyte backend (see worker.js).
// ============================================================
const API_BASE = "";

// Admin password = API_SECRET from backend .env
// Default is JSK@Admin2024 (same as your .env)

export type ToolId = "mass-dm" | "token-checker" | "onliner" | "server-joiner" | "booster" | "admin";
export const TOOL_LABELS: Record<ToolId, string> = {
  "mass-dm":       "Mass DM Sender",
  "token-checker": "Token Checker",
  onliner:         "Discord Onliner",
  "server-joiner": "Server Joiner",
  booster:         "Profile Booster",
  admin:           "All Tools (Admin Key)",
};
export type KeyExpiry = 1 | 6 | 12 | 24 | 72 | 168 | 720 | -1;
export const EXPIRY_LABELS: Record<number, string> = {
  1: "1 Hour", 6: "6 Hours", 12: "12 Hours", 24: "1 Day",
  72: "3 Days", 168: "7 Days", 720: "30 Days", [-1]: "Never",
};
export type KeyEntry = {
  id: number;
  key: string;
  toolId: string;
  label: string;
  createdAt: number;
  expiresAt: number | null;
  isActive: boolean;
};
export type ValidateResult = { valid: boolean; expiresAt?: number | null; createdAt?: number; reason?: string; label?: string; };

function adminHeaders(adminPass: string): HeadersInit {
  return {
    "Content-Type": "application/json",
    "X-API-Secret": adminPass,
  };
}

// Admin password check — simply tries to hit a protected endpoint
export async function checkAdminPassword(pass: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/api/keys`, {
      headers: { "X-API-Secret": pass },
    });
    return res.ok;
  } catch {
    return false;
  }
}

// Backend does not support changing API_SECRET at runtime
export async function setAdminPassword(_currentPass: string, _newPass: string): Promise<{ success: boolean; error?: string }> {
  return { success: false, error: "Password change not supported on server. Edit API_SECRET in .env on Wispbyte." };
}

export async function getAllEntries(adminPass: string): Promise<Record<ToolId, KeyEntry[]>> {
  const res = await fetch(`${API_BASE}/api/keys`, { headers: adminHeaders(adminPass) });
  const data = await res.json();
  const result: Record<ToolId, KeyEntry[]> = {
    "mass-dm": [], "token-checker": [], onliner: [], "server-joiner": [], booster: [], admin: [],
  };
  for (const entry of data.keys ?? []) {
    const id = entry.toolId as ToolId;
    if (result[id]) result[id].push(entry);
  }
  return result;
}

export function isKeyExpired(entry: KeyEntry): boolean {
  return !entry.isActive || (entry.expiresAt !== null && Date.now() > entry.expiresAt);
}

export async function createKey(
  toolId: ToolId,
  expiryHours: number,
  adminPass: string,
  label: string
): Promise<KeyEntry | null> {
  const res = await fetch(`${API_BASE}/api/keys`, {
    method: "POST",
    headers: adminHeaders(adminPass),
    body: JSON.stringify({ toolId, expiryHours, label }),
  });
  if (!res.ok) return null;
  return await res.json();
}

export async function deleteKey(id: number, adminPass: string): Promise<boolean> {
  const res = await fetch(`${API_BASE}/api/keys/${id}`, {
    method: "DELETE",
    headers: adminHeaders(adminPass),
  });
  const data = await res.json();
  return data.success === true;
}

export async function deleteExpiredKeys(adminPass: string): Promise<{ success: boolean; deleted: number }> {
  const res = await fetch(`${API_BASE}/api/admin/cleanup-expired`, {
    method: "POST",
    headers: adminHeaders(adminPass),
  });
  return await res.json();
}

export async function validateKey(toolId: ToolId, key: string): Promise<ValidateResult> {
  const res = await fetch(`${API_BASE}/api/validate-key`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ toolId, key }),
  });
  return await res.json();
}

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
): Promise<{ ok: boolean; tid?: string; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/api/token/start`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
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
      headers: { "Content-Type": "application/json" },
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
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tid, settings, keyRef: key, apiSecret: key }),
    });
    return await res.json();
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}

// Admin-only variants: the admin dashboard only ever has a tid (never the raw
// token), so these skip the `tokens` field entirely and target by tid.
export async function adminStopWorker(adminPass: string, tid: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/api/token/stop`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-API-Secret": adminPass },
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
      headers: { "Content-Type": "application/json", "X-API-Secret": adminPass },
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
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ keyRef: key, token, tid, apiSecret: key }),
    });
    return await res.json();
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}

export async function getMyTokens(key: string): Promise<{ ok: boolean; tokens?: LiveTokenInfo[]; error?: string }> {
  try {
    // Backend uses GET /api/my-tokens?apiSecret=...
    const res = await fetch(`${API_BASE}/api/my-tokens?apiSecret=${encodeURIComponent(key)}`);
    return await res.json();
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}

export async function getBotStatus(adminPass: string): Promise<{ ok: boolean; tokens?: unknown[]; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/api/status`, {
      headers: { "X-API-Secret": adminPass },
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
): Promise<{ ok: boolean; results?: unknown[]; summary?: unknown; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/api/server-join`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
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
      headers: { "Content-Type": "application/json" },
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
): Promise<{ ok: boolean; results?: unknown[]; summary?: unknown; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/api/boost`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key, tokens, guildId, ...opts, apiSecret: key }),
    });
    return await res.json();
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}

export async function getJoinHistory(adminPass: string): Promise<{ ok: boolean; history?: unknown[]; error?: string }> {
  try {
    const res = await fetch(`${API_BASE}/api/joins/history`, {
      headers: { "X-API-Secret": adminPass },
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
      headers: { "X-API-Secret": adminPass },
    });
    return await res.json();
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}
