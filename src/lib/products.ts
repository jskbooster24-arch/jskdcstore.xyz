// Central product catalog. Used by both client (display) and server (price lookup).
// Prices in USD. Server converts to INR at checkout (Cashfree India).

export type CategoryId = "boosts" | "nitro" | "members" | "accounts";

export type Variant = {
  id: string;
  name: string;
  priceUSD: number;
  stock: "In Stock" | "Out of Stock" | "On Demand";
  badge?: string | null;
};

export type Category = {
  id: CategoryId;
  label: string;
  tagline: string;
  description: string;
  /** Label for the contact field shown in checkout. */
  contactLabel: string;
  /** Placeholder for the contact field. */
  contactPlaceholder: string;
  variants: Variant[];
};

export const CATEGORIES: Category[] = [
  {
    id: "boosts",
    label: "Server Boosts",
    tagline: "Level up your Discord server instantly",
    description: "Premium Discord server boosts. 1 month or 3 month duration. Delivered within minutes.",
    contactLabel: "Discord Server Invite Link",
    contactPlaceholder: "https://discord.gg/your-server",
    variants: [
      { id: "boost_2_1m", name: "2x Server Boosts - 1 Month", priceUSD: 1.49, stock: "In Stock" },
      { id: "boost_6_1m", name: "6x Server Boosts - 1 Month", priceUSD: 3.99, stock: "In Stock" },
      { id: "boost_14_1m", name: "14x Server Boosts - 1 Month", priceUSD: 8.99, stock: "In Stock", badge: "Popular" },
      { id: "boost_20_1m", name: "20x Server Boosts - 1 Month", priceUSD: 11.99, stock: "In Stock" },
      { id: "boost_30_1m", name: "30x Server Boosts - 1 Month", priceUSD: 17.99, stock: "In Stock" },
      { id: "boost_2_3m", name: "2x Server Boosts - 3 Months", priceUSD: 3.99, stock: "In Stock" },
      { id: "boost_6_3m", name: "6x Server Boosts - 3 Months", priceUSD: 10.99, stock: "In Stock" },
      { id: "boost_14_3m", name: "14x Server Boosts - 3 Months", priceUSD: 22.99, stock: "In Stock", badge: "Best Value" },
      { id: "boost_20_3m", name: "20x Server Boosts - 3 Months", priceUSD: 29.99, stock: "In Stock" },
      { id: "boost_30_3m", name: "30x Server Boosts - 3 Months", priceUSD: 42.99, stock: "In Stock" },
    ],
  },
  {
    id: "nitro",
    label: "Discord Nitro",
    tagline: "Full Nitro perks at cheapest rates",
    description: "Genuine Discord Nitro — HD streaming, custom emoji, larger uploads & 2 boosts.",
    contactLabel: "Your Discord Username",
    contactPlaceholder: "e.g. @johndoe",
    variants: [
      { id: "nitro_1m", name: "Nitro 1 Month", priceUSD: 6.99, stock: "In Stock" },
      { id: "nitro_1y", name: "Nitro 1 Year", priceUSD: 69.00, stock: "In Stock", badge: "Best Deal" },
    ],
  },
  {
    id: "members",
    label: "Server Members",
    tagline: "Grow your server fast",
    description: "Add real & active members to your Discord server.",
    contactLabel: "Discord Server Invite Link",
    contactPlaceholder: "https://discord.gg/your-server",
    variants: [
      { id: "mem_1k_offline", name: "1,000 Offline Members", priceUSD: 4.99, stock: "In Stock" },
      { id: "mem_1k_online", name: "1,000 Online Members", priceUSD: 9.99, stock: "In Stock", badge: "Popular" },
      { id: "mem_1k_real", name: "1,000 Real Organic Members", priceUSD: 14.99, stock: "In Stock" },
    ],
  },
  {
    id: "accounts",
    label: "OG Accounts",
    tagline: "Rare aged Discord accounts",
    description: "Verified aged Discord accounts from 2015–2023. Perfect for collectors & OG flex.",
    contactLabel: "Your Discord Username (for delivery)",
    contactPlaceholder: "e.g. @johndoe",
    variants: [
      { id: "acc_2015", name: "2015 OG Account", priceUSD: 69, stock: "On Demand" },
      { id: "acc_2016", name: "2016 OG Account", priceUSD: 49, stock: "On Demand" },
      { id: "acc_2017", name: "2017 OG Account", priceUSD: 29, stock: "In Stock" },
      { id: "acc_2018", name: "2018 OG Account", priceUSD: 19, stock: "In Stock" },
      { id: "acc_2023", name: "2023 Verified Account", priceUSD: 5, stock: "In Stock" },
    ],
  },
];

export function findCategory(id: string): Category | undefined {
  return CATEGORIES.find((c) => c.id === id);
}
