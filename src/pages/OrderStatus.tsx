import { useEffect, useState } from "react";
import { Link } from "wouter";
import { CheckCircle2, XCircle, Loader2, Clock } from "lucide-react";
import { verifyCreditOrder, type CreditOrderStatus } from "@/lib/keyManager";

type OrderStatus = CreditOrderStatus;

export default function OrderStatus() {
  const [data, setData] = useState<OrderStatus | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const orderId = params.get("order_id");
    if (!orderId) {
      setData({ status: "UNKNOWN", error: "No order id in URL" });
      setLoading(false);
      return;
    }
    // Credit top-up orders are tagged with a "JSKCR" id prefix (see worker.js)
    const isCreditOrder = orderId.startsWith("JSKCR");
    const endpoint = isCreditOrder
      ? `/api/verify-credit-order?order_id=${encodeURIComponent(orderId)}`
      : `/api/verify-order?order_id=${encodeURIComponent(orderId)}`;
    fetch(endpoint)
      .then((r) => r.json())
      .then((d) => setData(d))
      .catch((e) => setData({ status: "UNKNOWN", error: e?.message || "Verification failed" }))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="pt-32 min-h-screen text-center">
        <Loader2 size={48} className="animate-spin text-purple-400 mx-auto" />
        <p className="mt-4 text-gray-400">Verifying your payment…</p>
      </div>
    );
  }

  const ok = data?.status === "PAID";
  const pending = data?.status === "ACTIVE" || data?.status === "PENDING";
  const isCredits = data?.purpose === "credits";

  return (
    <div className="pt-24 min-h-screen flex items-center justify-center px-4">
      <div className="max-w-md w-full card-dark rounded-2xl p-8 text-center" style={{ border: "1px solid rgba(179,26,255,0.4)" }}>
        {ok ? (
          <CheckCircle2 size={72} className="text-green-400 mx-auto mb-4" />
        ) : pending ? (
          <Clock size={72} className="text-yellow-400 mx-auto mb-4" />
        ) : (
          <XCircle size={72} className="text-red-400 mx-auto mb-4" />
        )}

        <h1 className="text-3xl font-black text-white mb-2">
          {ok ? "Payment Successful!" : pending ? "Payment Pending" : "Payment Failed"}
        </h1>
        <p className="text-gray-400 text-sm mb-6">
          {ok && isCredits && `${data?.creditsAdded?.toFixed(2) ?? ""} credits were added to your account.`}
          {ok && !isCredits && "Your order has been received. Our team will deliver shortly on Discord."}
          {pending && "We're waiting for confirmation from the bank. You'll get an email once complete."}
          {!ok && !pending && (data?.error || "The payment did not go through. No money was charged.")}
        </p>

        {data?.order_id && (
          <div className="text-left bg-purple-900/20 rounded-lg p-4 mb-6 text-sm space-y-1">
            <div className="flex justify-between"><span className="text-gray-500">Order ID</span><span className="text-white font-mono text-xs">{data.order_id}</span></div>
            {data.order_amount && (
              <div className="flex justify-between"><span className="text-gray-500">Amount</span><span className="text-white">₹{data.order_amount} {data.order_currency || "INR"}</span></div>
            )}
            {isCredits && ok && (
              <div className="flex justify-between"><span className="text-gray-500">New Balance</span><span className="text-yellow-300 font-bold">{data?.newBalance?.toFixed(2) ?? "—"} credits</span></div>
            )}
            <div className="flex justify-between"><span className="text-gray-500">Status</span><span className="text-white">{data.status}</span></div>
          </div>
        )}

        <div className="flex flex-col gap-2">
          {isCredits ? (
            <Link href="/dashboard" className="block py-3 rounded-xl text-white font-bold gradient-purple glow-btn">
              Back to Dashboard
            </Link>
          ) : (
            <>
              <a href="https://discord.gg/udHrZrp6Rw" target="_blank" rel="noreferrer"
                className="block py-3 rounded-xl text-white font-bold gradient-purple glow-btn">
                Join Discord for Delivery
              </a>
              <Link href="/products" className="block py-3 rounded-xl text-purple-300 font-semibold hover:bg-purple-900/30">
                Back to Products
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
