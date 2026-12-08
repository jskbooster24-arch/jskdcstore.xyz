import { useState, useMemo } from "react";
import { useParams, Link } from "wouter";
import { ChevronLeft, Minus, Plus, Check, ShoppingCart } from "lucide-react";
import { findCategory, type Variant } from "@/lib/products";
import { useCurrency } from "@/lib/currency";
import CashfreeCheckout from "@/components/CashfreeCheckout";

import imgBoost from "@/assets/product-boost.jpg";
import imgNitro from "@/assets/product-nitro.jpg";
import imgMembers from "@/assets/product-members.jpg";
import imgAccount from "@/assets/product-account.jpg";

const IMAGE_MAP: Record<string, string> = {
  boosts: imgBoost,
  nitro: imgNitro,
  members: imgMembers,
  accounts: imgAccount,
};

export default function CategoryDetail() {
  const params = useParams<{ category: string }>();
  const category = findCategory(params.category || "");
  const [selectedId, setSelectedId] = useState<string>(category?.variants[0]?.id || "");
  const [qty, setQty] = useState(1);
  const [showCheckout, setShowCheckout] = useState(false);
  const { format } = useCurrency();

  const selected: Variant | undefined = useMemo(
    () => category?.variants.find((v) => v.id === selectedId),
    [category, selectedId]
  );

  if (!category) {
    return (
      <div className="pt-24 min-h-screen text-center text-gray-400">
        <p>Category not found.</p>
        <Link href="/products" className="text-purple-400 underline">Back to products</Link>
      </div>
    );
  }

  const image = IMAGE_MAP[category.id];
  const unitPriceUSD = selected?.priceUSD ?? 0;
  const totalUSD = unitPriceUSD * qty;
  const canBuy = unitPriceUSD > 0 && qty > 0;

  return (
    <div className="pt-20 min-h-screen">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <Link href="/products" className="inline-flex items-center gap-2 text-purple-400 hover:text-purple-300 text-sm font-semibold mb-6">
          <ChevronLeft size={16} /> All Products
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.2fr] gap-8">
          <div className="relative aspect-square rounded-2xl overflow-hidden card-dark neon-border-hover sticky top-24 self-start"
            style={{ background: "linear-gradient(135deg, rgba(123,31,212,0.3), rgba(179,26,255,0.1))" }}>
            <img src={image} alt={category.label} className="w-full h-full object-cover" />
            <div className="absolute inset-0 pointer-events-none" style={{ boxShadow: "inset 0 0 80px rgba(179,26,255,0.3)" }} />
          </div>

          <div className="card-dark rounded-2xl p-6 sm:p-8">
            <h1 className="text-3xl sm:text-4xl font-black text-white mb-1">{category.label}</h1>
            <p className="text-purple-300 text-sm mb-4">{category.tagline}</p>
            <p className="text-gray-400 text-sm mb-6 leading-relaxed">{category.description}</p>

            <div className="flex items-baseline justify-between mb-6 pb-6 border-b border-purple-900/40">
              <div>
                <div className="text-4xl font-black gradient-text">{format(totalUSD)}</div>
                {qty > 1 && (
                  <div className="text-xs text-gray-500 mt-1">{format(unitPriceUSD)} each</div>
                )}
              </div>
              <div className="text-xs text-purple-300 uppercase tracking-wider font-semibold">
                {selected?.stock || "In Stock"}
              </div>
            </div>

            <h2 className="text-white font-bold text-sm uppercase tracking-wider mb-3">Variant</h2>
            <div className="space-y-2 mb-6 max-h-[400px] overflow-y-auto pr-2">
              {category.variants.map((v) => {
                const active = v.id === selectedId;
                return (
                  <button
                    key={v.id}
                    onClick={() => setSelectedId(v.id)}
                    className={`w-full text-left flex items-center justify-between gap-4 px-4 py-3 rounded-xl transition-all ${
                      active ? "border-2" : "border border-purple-900/40 hover:border-purple-600/60"
                    }`}
                    style={active
                      ? { borderColor: "rgb(179,26,255)", background: "rgba(179,26,255,0.1)" }
                      : { background: "rgba(20,5,40,0.5)" }}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="text-white font-semibold text-sm flex items-center gap-2">
                        {active && <Check size={14} className="text-purple-400 shrink-0" />}
                        <span className="truncate">{v.name}</span>
                        {v.badge && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full gradient-purple text-white font-bold shrink-0">
                            {v.badge}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-gray-500 mt-0.5">{v.stock}</div>
                    </div>
                    <div className="text-white font-bold text-sm shrink-0">{format(v.priceUSD)}</div>
                  </button>
                );
              })}
            </div>

            <div className="mb-6">
              <h2 className="text-white font-bold text-sm uppercase tracking-wider mb-3">Quantity</h2>
              <div className="flex items-center gap-3">
                <button onClick={() => setQty(Math.max(1, qty - 1))}
                  className="w-11 h-11 rounded-xl flex items-center justify-center text-white"
                  style={{ background: "rgba(179,26,255,0.15)", border: "1px solid rgba(179,26,255,0.3)" }}>
                  <Minus size={16} />
                </button>
                <input type="number" min="1" value={qty}
                  onChange={(e) => setQty(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-20 h-11 rounded-xl text-center text-white font-bold outline-none"
                  style={{ background: "rgba(20,5,40,0.6)", border: "1px solid rgba(179,26,255,0.3)" }} />
                <button onClick={() => setQty(qty + 1)}
                  className="w-11 h-11 rounded-xl flex items-center justify-center text-white"
                  style={{ background: "rgba(179,26,255,0.15)", border: "1px solid rgba(179,26,255,0.3)" }}>
                  <Plus size={16} />
                </button>
              </div>
            </div>

            <button disabled={!canBuy} onClick={() => setShowCheckout(true)}
              className="w-full py-4 rounded-xl text-white font-bold text-base flex items-center justify-center gap-2 gradient-purple glow-btn transition-all hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100">
              <ShoppingCart size={18} />
              Buy Now — {canBuy ? format(totalUSD) : "Select variant"}
            </button>

            <p className="text-center text-xs text-gray-500 mt-4">
              Secure payment via Cashfree • UPI / Cards / NetBanking • Instant invoice
            </p>
          </div>
        </div>
      </div>

      {showCheckout && selected && canBuy && (
        <CashfreeCheckout
          variantId={selected.id}
          variantName={selected.name}
          quantity={qty}
          unitPriceUSD={unitPriceUSD}
          contactLabel={category.contactLabel}
          contactPlaceholder={category.contactPlaceholder}
          onClose={() => setShowCheckout(false)}
        />
      )}
    </div>
  );
}
