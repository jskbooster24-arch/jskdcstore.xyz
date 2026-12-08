import { useState } from "react";
import { CATEGORIES } from "@/lib/products";
import AnimatedProductCard from "@/components/AnimatedProductCard";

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

export default function Products() {
  const [query, setQuery] = useState("");

  const filtered = CATEGORIES.filter((c) =>
    !query || c.label.toLowerCase().includes(query.toLowerCase()) || c.id.includes(query.toLowerCase())
  );

  return (
    <div className="pt-16 min-h-screen">
      <div className="hero-bg py-12 text-center">
        <h1 className="text-3xl sm:text-4xl font-black text-white mb-2">
          Our <span className="gradient-text">Products</span>
        </h1>
        <p className="text-gray-400 text-sm max-w-xl mx-auto px-4">
          Pick a category to see all options & prices.
        </p>
        <div className="max-w-xs mx-auto mt-5 px-4">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search…"
            className="w-full px-4 py-2 rounded-lg text-sm text-white placeholder-gray-500 outline-none"
            style={{ background: "rgba(179,26,255,0.08)", border: "1px solid rgba(179,26,255,0.25)" }}
          />
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-10">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
          {filtered.map((cat) => (
            <AnimatedProductCard
              key={cat.id}
              href={`/products/${cat.id}`}
              image={IMAGE_MAP[cat.id]}
              title={cat.label}
            />
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="text-center py-20 text-gray-500">No categories found.</div>
        )}

        <div
          className="mt-14 text-center rounded-3xl p-8"
          style={{
            background: "linear-gradient(135deg, rgba(123,31,212,0.2), rgba(179,26,255,0.1))",
            border: "1px solid rgba(179,26,255,0.25)",
          }}
        >
          <h2 className="text-xl font-black text-white mb-2">Need Something Custom?</h2>
          <p className="text-gray-400 text-sm mb-5">Bulk orders or special deals — DM us on Discord.</p>
          <a href="https://discord.gg/udHrZrp6Rw" target="_blank" rel="noreferrer"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold text-white gradient-purple hover:opacity-90 transition-all hover:scale-105">
            Contact on Discord
          </a>
        </div>
      </div>
    </div>
  );
}
