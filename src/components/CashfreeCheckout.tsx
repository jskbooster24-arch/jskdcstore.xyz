import { useState, useEffect } from "react";
import { X, Loader2 } from "lucide-react";
import { useCurrency } from "@/lib/currency";

type Props = {
  variantId: string;
  variantName: string;
  quantity: number;
  unitPriceUSD: number;
  contactLabel: string;
  contactPlaceholder: string;
  onClose: () => void;
};

let cashfreeLoaderPromise: Promise<any> | null = null;
function loadCashfree(): Promise<any> {
  if (cashfreeLoaderPromise) return cashfreeLoaderPromise;
  cashfreeLoaderPromise = new Promise((resolve, reject) => {
    if ((window as any).Cashfree) return resolve((window as any).Cashfree);
    const s = document.createElement("script");
    s.src = "https://sdk.cashfree.com/js/v3/cashfree.js";
    s.async = true;
    s.onload = () => resolve((window as any).Cashfree);
    s.onerror = () => reject(new Error("Failed to load Cashfree SDK"));
    document.head.appendChild(s);
  });
  return cashfreeLoaderPromise;
}

export default function CashfreeCheckout({
  variantId, variantName, quantity, unitPriceUSD,
  contactLabel, contactPlaceholder, onClose,
}: Props) {
  const { format } = useCurrency();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [contact, setContact] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { loadCashfree().catch(() => {}); }, []);

  const total = unitPriceUSD * quantity;

  async function handlePay(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !email.trim()) {
      setError("Please fill name & email.");
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError("Please enter a valid email.");
      return;
    }
    if (!contact.trim()) {
      setError(`Please enter ${contactLabel.toLowerCase()}.`);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          variant_id: variantId,
          quantity,
          customer_name: name.trim(),
          customer_email: email.trim(),
          customer_note: `${contactLabel}: ${contact.trim()}`,
        }),
      });
      // Read raw text first so we can show a helpful error if HTML came back.
      const raw = await res.text();
      let data: any;
      try { data = JSON.parse(raw); }
      catch {
        throw new Error(
          "Payment API returned an unexpected response. The Netlify function may not be deployed. Make sure CASHFREE_APP_ID & CASHFREE_SECRET_KEY are set in Netlify env vars."
        );
      }
      if (!res.ok) throw new Error(data?.error || "Could not create order.");
      const Cashfree = await loadCashfree();
      const cf = Cashfree({ mode: data.mode || "production" });
      await cf.checkout({
        paymentSessionId: data.payment_session_id,
        redirectTarget: "_self",
      });
    } catch (err: any) {
      setError(err?.message || "Payment failed to start. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.8)", backdropFilter: "blur(8px)" }}>
      <div className="relative w-full max-w-md card-dark rounded-2xl p-6 sm:p-8 max-h-[90vh] overflow-y-auto" style={{ border: "1px solid rgba(179,26,255,0.4)" }}>
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-white" aria-label="Close">
          <X size={20} />
        </button>

        <h2 className="text-2xl font-black text-white mb-1">Checkout</h2>
        <p className="text-sm text-gray-400 mb-1">{variantName} × {quantity}</p>
        <p className="text-3xl font-black gradient-text mb-6">{format(total)}</p>

        <form onSubmit={handlePay} className="space-y-3">
          <div>
            <label className="text-xs font-bold text-purple-300 uppercase tracking-wider">Full Name</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} required placeholder="John Doe"
              className="mt-1 w-full px-4 py-2.5 rounded-lg text-white outline-none text-sm"
              style={{ background: "rgba(20,5,40,0.6)", border: "1px solid rgba(179,26,255,0.3)" }} />
          </div>
          <div>
            <label className="text-xs font-bold text-purple-300 uppercase tracking-wider">Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@email.com"
              className="mt-1 w-full px-4 py-2.5 rounded-lg text-white outline-none text-sm"
              style={{ background: "rgba(20,5,40,0.6)", border: "1px solid rgba(179,26,255,0.3)" }} />
          </div>
          <div>
            <label className="text-xs font-bold text-purple-300 uppercase tracking-wider">{contactLabel}</label>
            <input type="text" value={contact} onChange={(e) => setContact(e.target.value)} required placeholder={contactPlaceholder}
              className="mt-1 w-full px-4 py-2.5 rounded-lg text-white outline-none text-sm"
              style={{ background: "rgba(20,5,40,0.6)", border: "1px solid rgba(179,26,255,0.3)" }} />
          </div>

          {error && (
            <div className="text-sm text-red-300 px-3 py-2 rounded-lg" style={{ background: "rgba(255,0,0,0.1)", border: "1px solid rgba(255,0,0,0.3)" }}>
              {error}
            </div>
          )}

          <button type="submit" disabled={loading}
            className="w-full py-3 rounded-xl text-white font-bold gradient-purple glow-btn flex items-center justify-center gap-2 disabled:opacity-50">
            {loading ? <><Loader2 size={16} className="animate-spin" /> Starting payment…</> : `Pay ${format(total)} via Cashfree`}
          </button>

          <p className="text-center text-[11px] text-gray-500 mt-2">
            All payments processed in INR via Cashfree. Invoice & receipt will be emailed automatically.
          </p>
        </form>
      </div>
    </div>
  );
}
