import { Shield } from "lucide-react";

const SECTIONS: { title: string; body: string[] }[] = [
  {
    title: "1. Who we are",
    body: [
      "JSK Store (\"we\", \"us\") operates jskdcstore.xyz and its related tools. This policy explains what information we collect from visitors and account holders, and how we use it.",
    ],
  },
  {
    title: "2. Information we collect",
    body: [
      "Account information: a username, a password (stored only as a one-way hash, never in plain text), and, if you choose to sign in with Discord or Google, the basic profile information those providers share with us (such as your Discord/Google account ID and username).",
      "Order information: your name, email address, and the Discord server invite link you provide at checkout, so we can deliver what you purchased.",
      "Usage information: which tools you use, how many actions you run (such as server joins or profile boosts), your credit balance, and basic technical details like your IP address and country, which we log for security and abuse prevention.",
    ],
  },
  {
    title: "3. How we use your information",
    body: [
      "To create and secure your account, process orders, deliver purchased products, operate the credit-based tools, and prevent abuse of our services.",
      "We do not sell your personal information to third parties, and we do not use it for advertising.",
    ],
  },
  {
    title: "4. Discord and Google sign-in",
    body: [
      "If you sign in with Discord or Google, we only request the minimum information needed to identify your account (your public profile and, where applicable, email address). We do not post on your behalf or access your messages, servers, or contacts.",
    ],
  },
  {
    title: "5. Data retention",
    body: [
      "We keep account and activity records for as long as your account is active, and for a reasonable period afterward for security and legal purposes. You may ask us to delete your account and associated data by contacting us on Discord.",
    ],
  },
  {
    title: "6. Security",
    body: [
      "Passwords are stored as salted hashes. Access to administrative data is restricted to the site owner. No method of storage or transmission is 100% secure, but we take reasonable steps to protect your information.",
    ],
  },
  {
    title: "7. Your choices",
    body: [
      "You can update your username and password at any time from your account. You can request account deletion or ask what data we hold about you by contacting us.",
    ],
  },
  {
    title: "8. Changes to this policy",
    body: [
      "We may update this policy from time to time. Material changes will be reflected by updating the date below.",
    ],
  },
  {
    title: "9. Contact us",
    body: [
      "Questions about this policy can be sent to us on our Discord server, linked in the footer of this site.",
    ],
  },
];

export default function PrivacyPolicy() {
  return (
    <div className="pt-16 min-h-screen">
      <div className="hero-bg py-14 text-center">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ background: "rgba(179,26,255,0.15)" }}>
          <Shield size={28} className="text-purple-400" />
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-white mb-2">
          Privacy <span className="gradient-text">Policy</span>
        </h1>
        <p className="text-gray-500 text-sm">Last updated: December 2026</p>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-14 space-y-8">
        {SECTIONS.map((s) => (
          <div key={s.title} className="card-dark rounded-2xl p-6">
            <h2 className="text-white font-bold text-lg mb-3">{s.title}</h2>
            {s.body.map((p, i) => (
              <p key={i} className="text-gray-400 text-sm leading-relaxed mb-2 last:mb-0">{p}</p>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
