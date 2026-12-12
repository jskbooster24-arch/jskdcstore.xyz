import { FileText } from "lucide-react";

const SECTIONS: { title: string; body: string[] }[] = [
  {
    title: "1. Acceptance of terms",
    body: [
      "By accessing or using jskdcstore.xyz, its tools, or any account on this site, you agree to these Terms of Service. If you do not agree, please do not use the site.",
    ],
  },
  {
    title: "2. Accounts",
    body: [
      "You are responsible for keeping your username, password, and any linked Discord/Google sign-in secure. You are responsible for all activity carried out under your account. Do not share your login with anyone.",
      "We may suspend or terminate an account that violates these terms, abuses our tools, or is used for illegal activity.",
    ],
  },
  {
    title: "3. Credits and payments",
    body: [
      "Some tools on this site are billed using a credit balance, where $1 equals 1 credit. Credits are deducted automatically as you use metered tools (for example, per server join, per profile boost, per token check, or per 24 hours an account stays online through our bot server).",
      "Credit costs are set by us and may change over time. Credits are non-refundable once consumed, and remaining unused credits are non-transferable between accounts.",
      "Payments for products and credits are processed through our payment provider. Orders are typically delivered after payment is confirmed; delivery times may vary.",
    ],
  },
  {
    title: "4. Acceptable use",
    body: [
      "You agree not to use our tools to harass, spam, or harm others, to violate Discord's Terms of Service or Community Guidelines, or to break any applicable law.",
      "We may refuse service, limit usage, or ban accounts that we reasonably believe are being used for abuse, fraud, or illegal purposes.",
    ],
  },
  {
    title: "5. No warranty",
    body: [
      "Tools are provided \"as is\". Discord accounts used with our tools (such as the 24/7 onliner, mass DM, server joiner, or booster tools) may be subject to action by Discord, including suspension, at Discord's sole discretion. We are not affiliated with or endorsed by Discord Inc.",
    ],
  },
  {
    title: "6. Limitation of liability",
    body: [
      "To the maximum extent permitted by law, we are not liable for indirect, incidental, or consequential damages arising from your use of this site or its tools, including action taken against your Discord account by Discord or any other third party.",
    ],
  },
  {
    title: "7. Changes to these terms",
    body: [
      "We may update these terms from time to time. Continued use of the site after changes take effect means you accept the updated terms.",
    ],
  },
  {
    title: "8. Contact us",
    body: [
      "Questions about these terms can be sent to us on our Discord server, linked in the footer of this site.",
    ],
  },
];

export default function TermsOfService() {
  return (
    <div className="pt-16 min-h-screen">
      <div className="hero-bg py-14 text-center">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4" style={{ background: "rgba(179,26,255,0.15)" }}>
          <FileText size={28} className="text-purple-400" />
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-white mb-2">
          Terms of <span className="gradient-text">Service</span>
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
