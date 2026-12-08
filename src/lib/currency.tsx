import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Currency = "USD" | "INR";
// Conversion: 1 USD = 98 INR (manual rate; bump in one place when needed).
export const USD_TO_INR = 98;

type Ctx = {
  currency: Currency;
  setCurrency: (c: Currency) => void;
  format: (usd: number) => string;
};

const CurrencyContext = createContext<Ctx | null>(null);

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState<Currency>("USD");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("jsk_currency");
      if (saved === "USD" || saved === "INR") setCurrencyState(saved);
    } catch {}
  }, []);

  const setCurrency = (c: Currency) => {
    setCurrencyState(c);
    try { localStorage.setItem("jsk_currency", c); } catch {}
  };

  const format = (usd: number) => {
    if (usd === 0) return "Custom";
    if (currency === "USD") return `$${usd.toFixed(2)}`;
    const inr = Math.round(usd * USD_TO_INR);
    return `₹${inr.toLocaleString("en-IN")}`;
  };

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency, format }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const ctx = useContext(CurrencyContext);
  if (!ctx) throw new Error("useCurrency must be used inside CurrencyProvider");
  return ctx;
}
