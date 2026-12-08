====================================================
  JSK STORE — CLOUDFLARE PAGES DEPLOY GUIDE
====================================================

Backend already running on Wispbyte:
  http://78.154.103.51:12446

Frontend will be on Cloudflare Pages (free).

----------------------------------------------------
STEP 1 — GitHub te upload karo
----------------------------------------------------
1. https://github.com → New repository banao (public ya private)
2. ZIP extract karke saari files us repo vich upload kar do
   (ya git use karo)

----------------------------------------------------
STEP 2 — Cloudflare Pages te connect
----------------------------------------------------
1. https://dash.cloudflare.com → Workers & Pages → Create → Pages
2. "Connect to Git" → apna GitHub repo chuno
3. Build settings:
     Framework preset : Vite
     Build command    : npm run build
     Build output dir : dist
     Node version     : 20 (Environment variables vich NODE_VERSION=20)
4. Save and Deploy

----------------------------------------------------
STEP 3 — Domain (optional)
----------------------------------------------------
Cloudflare free subdomain dega:  jsk-store.pages.dev
Custom domain bhi add kar sakde ho.

----------------------------------------------------
STEP 4 — Test
----------------------------------------------------
1. Site kholo
2. /admin → password: JSK@Admin2024  (backend .env da API_SECRET)
3. Tools try karo (Onliner, Joiner etc.)

----------------------------------------------------
IMPORTANT NOTES
----------------------------------------------------
• Backend CORS already open hai (origins=*)
• Agar Wispbyte IP/port change hove ta
  src/lib/keyManager.ts vich API_BASE update karo te redeploy
• Cashfree payment (buy products) pehle Netlify function te si.
  Hun payments work nahi karange jab tak alag Worker/function na banaye.
  Tools + keys + admin fully backend te chal rahe ne.
• Admin password change nahi hunda frontend ton.
  Change karna hai ta Wispbyte te .env vich API_SECRET edit karo.

----------------------------------------------------
Wispbyte server check
----------------------------------------------------
Browser vich kholo:
  http://78.154.103.51:12446/
  → {"name":"JSK Bot Server","status":"running"...} auna chahida

Discord: https://discord.gg/udHrZrp6Rw
====================================================
