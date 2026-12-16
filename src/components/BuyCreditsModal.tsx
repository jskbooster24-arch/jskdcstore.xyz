import { useState } from "react";
import { X, Loader2, Wallet } from "lucide-react";
import { createCreditOrder } from "@/lib/keyManager";

type Props = { onClose: () => void };

const PRESETS = [5, 10, 25, 50];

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

export default function BuyCreditsModal({ onClose }: Props) {
  const [amount, setAmount] = useState<number>(10);
  const [custom, setCustom] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const effectiveAmount = custom.trim() ? parseFloat(custom) : amount;

  const handlePay = async () => {
    setError("");
    if (!effectiveAmount || effectiveAmount < 1) {
      setError("Minimum top-up is $1.");
      return;
    }
    if (effectiveAmount > 1000) {
      setError("Maximum top-up is $1000. Contact the owner for larger amounts.");
      return;
    }
    setLoading(true);
    const res = await createCreditOrder(effectiveAmount);
    if (!res.payment_session_id) {
      setError(res.error || "Could not start payment.");
      setLoading(false);
      return;
    }
    try {
      const Cashfree = await loadCashfree();
      const cf = Cashfree({ mode: res.mode || "production" });
      await cf.checkout({ paymentSessionId: res.payment_session_id, redirectTarget: "_self" });
    } catch (e: any) {
      setError(e?.message || "Payment failed to start.");
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.8)", backdropFilter: "blur(8px)" }}>
      <div className="relative w-full max-w-md card-dark rounded-2xl p-6 sm:p-8" style={{ border: "1px solid rgba(179,26,255,0.4)" }}>
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-white" aria-label="Close">
          <X size={20} />
        </button>

        <div className="flex items-center gap-2 mb-1">
          <Wallet size={22} className="text-yellow-400" />
          <h2 className="text-2xl font-black text-white">Buy Credits</h2>
        </div>
        <p className="text-sm text-gray-400 mb-6">$1 = 1 credit. Credits never expire and work across every tool.</p>

        <div className="grid grid-cols-4 gap-2 mb-3">
          {PRESETS.map((p) => (
            <button key={p} type="button"
              onClick={() => { setAmount(p); setCustom(""); }}
              className={`py-2.5 rounded-xl text-sm font-bold transition-all ${!custom && amount === p ? "text-white gradient-purple" : "text-gray-300"}`}
              style={!(!custom && amount === p) ? { background: "rgba(179,26,255,0.08)", border: "1px solid rgba(179,26,255,0.2)" } : {}}>
              ${p}
            </button>
          ))}
        </div>

        <label className="block text-xs font-bold text-purple-300 uppercase tracking-wider mb-1">Or enter a custom amount (USD)</label>
        <input type="number" min={1} max={1000} step="1" value={custom} onChange={(e) => setCustom(e.target.value)}
          placeholder="e.g. 15"
          className="w-full px-4 py-2.5 rounded-lg text-white outline-none text-sm mb-4"
          style={{ background: "rgba(20,5,40,0.6)", border: "1px solid rgba(179,26,255,0.3)" }} />

        <div className="flex items-center justify-between rounded-xl p-3 mb-4" style={{ background: "rgba(245,166,35,0.08)", border: "1px solid rgba(245,166,35,0.2)" }}>
          <span className="text-sm text-gray-300">You'll receive</span>
          <span className="text-lg font-black text-yellow-300">{(effectiveAmount || 0).toFixed(2)} credits</span>
        </div>

        {error && (
          <div className="text-sm text-red-300 px-3 py-2 rounded-lg mb-4" style={{ background: "rgba(255,0,0,0.1)", border: "1px solid rgba(255,0,0,0.3)" }}>
            {error}
          </div>
        )}

        <button onClick={handlePay} disabled={loading}
          className="w-full py-3 rounded-xl text-white font-bold gradient-purple glow-btn flex items-center justify-center gap-2 disabled:opacity-50">
          {loading ? <><Loader2 size={16} className="animate-spin" /> Starting payment...</> : `Pay $${(effectiveAmount || 0).toFixed(2)} via Cashfree`}
        </button>
        <p className="text-center text-[11px] text-gray-500 mt-3">All payments processed in INR via Cashfree. Credits are added automatically once payment is confirmed.</p>
      </div>
    </div>
  );
}
