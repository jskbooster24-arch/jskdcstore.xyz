import { CATEGORIES } from "./src/lib/products.ts";

// Hostname, not a raw IP: Cloudflare Workers refuse to fetch() a bare IP
// address (error 1003 "Direct IP Access Not Allowed"). Wispbyte's https
// subdomain sometimes 30x-redirects a POST to a port-less URL on the same
// host; the hostname-only comparison below absorbs that redirect internally
// instead of leaking it back to the browser (which would downgrade it to GET).
const BACKEND = "http://jsktools.wispbyte.app:12446";
const USD_TO_INR = 98; // keep same as src/lib/currency.tsx
const CASHFREE_API = "https://api.cashfree.com/pg"; // production
const CASHFREE_VERSION = "2023-08-01";

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });

function findVariant(id) {
  for (const c of CATEGORIES) {
    const v = c.variants.find((x) => x.id === id);
    if (v) return v;
  }
  return null;
}

function cfHeaders(env) {
  return {
    "Content-Type": "application/json",
    "x-api-version": CASHFREE_VERSION,
    "x-client-id": env.CASHFREE_APP_ID,
    "x-client-secret": env.CASHFREE_SECRET_KEY,
  };
}

async function createOrder(request, env, origin) {
  if (!env.CASHFREE_APP_ID || !env.CASHFREE_SECRET_KEY) {
    return json({ error: "Payment not configured: set CASHFREE_APP_ID and CASHFREE_SECRET_KEY in Cloudflare." }, 500);
  }
  let body;
  try { body = await request.json(); } catch { return json({ error: "Invalid request" }, 400); }

  const variant = findVariant(body.variant_id);
  if (!variant) return json({ error: "Unknown product" }, 400);
  if (variant.stock === "Out of Stock") return json({ error: "This item is out of stock" }, 400);

  const quantity = Math.max(1, Math.min(100, parseInt(body.quantity, 10) || 1));
  const name = String(body.customer_name || "").trim().slice(0, 100);
  const email = String(body.customer_email || "").trim().slice(0, 150);
  const note = String(body.customer_note || "").trim().slice(0, 400);
  if (!name || !/^\S+@\S+\.\S+$/.test(email)) return json({ error: "Invalid name or email" }, 400);

  // Price always comes from the server-side catalog, never from the browser
  const amount = Math.round(variant.priceUSD * quantity * USD_TO_INR);
  const orderId = "JSK" + Date.now() + Math.floor(Math.random() * 1000);

  const res = await fetch(`${CASHFREE_API}/orders`, {
    method: "POST",
    headers: cfHeaders(env),
    body: JSON.stringify({
      order_id: orderId,
      order_amount: amount,
      order_currency: "INR",
      customer_details: {
        customer_id: "cust_" + orderId,
        customer_name: name,
        customer_email: email,
        customer_phone: "9999999999", // Cashfree requires a phone; the form doesn't collect one
      },
      order_meta: {
        return_url: `${origin}/order-status?order_id={order_id}`,
      },
      order_note: `${variant.name} x${quantity} | ${note}`.slice(0, 450),
      order_tags: { item: variant.id, qty: String(quantity), contact: note.slice(0, 255) },
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) return json({ error: data.message || "Cashfree error" }, 502);

  return json({
    order_id: data.order_id,
    payment_session_id: data.payment_session_id,
    mode: "production",
  });
}

async function verifyOrder(url, env) {
  const orderId = url.searchParams.get("order_id");
  if (!orderId) return json({ status: "UNKNOWN", error: "No order id" }, 400);

  const res = await fetch(`${CASHFREE_API}/orders/${encodeURIComponent(orderId)}`, {
    headers: cfHeaders(env),
  });
  const d = await res.json().catch(() => ({}));
  if (!res.ok) return json({ status: "UNKNOWN", error: d.message || "Order not found" });

  const s = d.order_status;
  const status = ["PAID", "ACTIVE", "EXPIRED", "TERMINATED"].includes(s) ? s : "PENDING";
  return json({
    status,
    order_id: d.order_id,
    order_amount: d.order_amount,
    order_currency: d.order_currency,
    customer_email: d.customer_details?.customer_email,
  });
}

async function resolveUser(request) {
  const auth = request.headers.get("Authorization");
  if (!auth) return null;
  try {
    const res = await fetch(`${BACKEND}/api/auth/me`, { headers: { Authorization: auth } });
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    return data && data.ok ? data.user : null;
  } catch {
    return null;
  }
}

async function createCreditOrder(request, env, origin) {
  if (!env.CASHFREE_APP_ID || !env.CASHFREE_SECRET_KEY) {
    return json({ error: "Payment not configured: set CASHFREE_APP_ID and CASHFREE_SECRET_KEY in Cloudflare." }, 500);
  }
  const user = await resolveUser(request);
  if (!user) return json({ error: "Login required" }, 401);

  let body;
  try { body = await request.json(); } catch { return json({ error: "Invalid request" }, 400); }

  const amountUsd = Math.round((parseFloat(body.amountUsd) || 0) * 100) / 100;
  if (!(amountUsd >= 1 && amountUsd <= 1000)) {
    return json({ error: "Amount must be between $1 and $1000" }, 400);
  }

  const amountInr = Math.round(amountUsd * USD_TO_INR);
  const orderId = "JSKCR" + Date.now() + Math.floor(Math.random() * 1000);

  const res = await fetch(`${CASHFREE_API}/orders`, {
    method: "POST",
    headers: cfHeaders(env),
    body: JSON.stringify({
      order_id: orderId,
      order_amount: amountInr,
      order_currency: "INR",
      customer_details: {
        customer_id: user.id,
        customer_name: user.username,
        customer_email: `${user.username}@jskdcstore.xyz`,
        customer_phone: "9999999999",
      },
      order_meta: {
        return_url: `${origin}/order-status?order_id={order_id}`,
      },
      order_note: `Credit top-up for ${user.username}`,
      order_tags: { purpose: "credits", userId: user.id, amountUsd: String(amountUsd) },
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) return json({ error: data.message || "Cashfree error" }, 502);

  return json({ order_id: data.order_id, payment_session_id: data.payment_session_id, mode: "production" });
}

async function verifyCreditOrder(url, env) {
  const orderId = url.searchParams.get("order_id");
  if (!orderId) return json({ status: "UNKNOWN", error: "No order id" }, 400);

  const res = await fetch(`${CASHFREE_API}/orders/${encodeURIComponent(orderId)}`, { headers: cfHeaders(env) });
  const d = await res.json().catch(() => ({}));
  if (!res.ok) return json({ status: "UNKNOWN", error: d.message || "Order not found" });

  const s = d.order_status;
  const status = ["PAID", "ACTIVE", "EXPIRED", "TERMINATED"].includes(s) ? s : "PENDING";
  const tags = d.order_tags || {};

  if (status === "PAID" && tags.purpose === "credits" && tags.userId && tags.amountUsd) {
    if (!env.BACKEND_WORKER_SECRET) {
      return json({ status, order_id: d.order_id, purpose: "credits", error: "Credits not applied: BACKEND_WORKER_SECRET isn't set in Cloudflare." });
    }
    const confirmRes = await fetch(`${BACKEND}/api/credits/confirm-purchase`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Worker-Secret": env.BACKEND_WORKER_SECRET },
      body: JSON.stringify({ userId: tags.userId, orderId: d.order_id, amount: parseFloat(tags.amountUsd) }),
    });
    const confirmData = await confirmRes.json().catch(() => ({}));
    return json({
      status, order_id: d.order_id, order_amount: d.order_amount, order_currency: d.order_currency,
      purpose: "credits",
      creditsAdded: confirmRes.ok && confirmData.ok ? parseFloat(tags.amountUsd) : 0,
      newBalance: confirmData.credits,
    });
  }

  return json({
    status, order_id: d.order_id, order_amount: d.order_amount, order_currency: d.order_currency,
    customer_email: d.customer_details?.customer_email,
    purpose: tags.purpose === "credits" ? "credits" : "product",
  });
}

async function proxyBackend(request, url) {
  const headers = new Headers(request.headers);
  headers.delete("host");
  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  const body = hasBody ? await request.arrayBuffer() : undefined;
  const backendHostname = new URL(BACKEND).hostname;

  let target = BACKEND + url.pathname + url.search;
  let res;
  for (let i = 0; i < 5; i++) {
    res = await fetch(target, { method: request.method, headers, body, redirect: "manual" });
    const loc = res.headers.get("Location");
    if (res.status >= 300 && res.status < 400 && loc) {
      const next = new URL(loc, target);
      // Only chase redirects that land back on OUR backend (e.g. Flask's
      // trailing-slash redirects), matching by hostname alone so a Location
      // header that omits the port still counts as "our backend". A redirect
      // to Discord/Google/our own frontend (OAuth) must go to the BROWSER
      // untouched, not be fetched here.
      if (next.hostname === backendHostname) {
        target = next.toString();
        continue;
      }
      return Response.redirect(next.toString(), res.status);
    }
    break;
  }
  return new Response(res.body, res);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (!path.startsWith("/api/")) return env.ASSETS.fetch(request);

    try {
      if (path === "/api/create-order" && request.method === "POST") {
        return await createOrder(request, env, url.origin);
      }
      if (path === "/api/verify-order" && request.method === "GET") {
        return await verifyOrder(url, env);
      }
      if (path === "/api/create-credit-order" && request.method === "POST") {
        return await createCreditOrder(request, env, url.origin);
      }
      if (path === "/api/verify-credit-order" && request.method === "GET") {
        return await verifyCreditOrder(url, env);
      }
      return await proxyBackend(request, url);
    } catch (e) {
      return json({ error: "Server error", detail: String(e) }, 502);
    }
  },
};
