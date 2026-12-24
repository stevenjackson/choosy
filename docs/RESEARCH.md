Side-by-Side Comparison

| Feature           | Private Web App (PWA)                                               | Native Android App (.APK)                                                                      |
| ----------------- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Installation      | Open a URL in Chrome and tap "Add to Home Screen."                  | Must download a raw .apk file and bypass Android security warnings.                            |
| Updates           | Instant—just refresh the page when you push new code.               | Requires rebuilding, re-signing, and manually reinstalling on every phone.                     |
| Google Play Store | Not needed (hosted privately on Vercel, Netlify, or a home server). | Publishing privately requires a $25 Google Play Developer account and Google's review process. |
| Cross-Device      | Works on Android, iPhones, tablets, and desktop browsers.           | Android-only.                                                                                  |
| Hardware Access   | Good (supports camera, push notifications, and GPS).                | Full access (background location tracking, SMS/call logs, system-level widgets).               |

## Cloudflare access

- You can set up one unified security policy in Cloudflare Access covering *.smithfamily.org. Once a family member logs into one app, they are automatically authenticated across all your other subdomains for the rest of their session (e.g., 30 days).

- Instead of making your family copy-paste 6-digit codes from their email, you can connect Google as an Identity Provider (IdP) inside Cloudflare Access.
  • How it works for your family: When they open your app on their Android phone, Cloudflare shows a "Sign in with Google" button. Because their Android phone is already signed into their Google account, they just tap their profile—no passwords or emailed PINs required.
  • How it stays locked down: Even though anyone can click "Sign in with Google," Cloudflare checks their Google email address against your private allowlist. If their exact Gmail address isn't on your approved list, Cloudflare blocks them immediately.
  • Setup effort: It takes about 10 minutes of one-time setup in the free Google Cloud Console to generate an OAuth Client ID and paste it into Cloudflare Access.
  (Note: Once authenticated, Cloudflare sets an encrypted browser cookie on their phone. If you configure the session duration to 1 month, they will only see that Google login screen once every 30 days.)

## Hosting options

you deploy your web app to a standard host (like Vercel, Netlify, or Render)

### Does cloudflare have free hosting?

## The "Local-First" Architecture

1. The PWA Shell (Cloud Hosted):
   • Hosted on Cloudflare Pages, Vercel, or GitHub Pages.
   • Your PWA's Service Worker caches the app's UI code locally on the phone. Once installed, the app opens instantly even in Airplane Mode.
2. Local Client Storage (On the Phone):
   • Your PWA reads and writes directly to IndexedDB (or SQLite WASM) on the Android device.
   • Every action feels instant, works at the grocery store or on an airplane, and queues up a list of "unsynced deltas."
3. The Home Server API (Strictly Local Network):
   • Runs on a Raspberry Pi, NAS, or old laptop on your home LAN (http://192.168.1.50:8080 or http://homeserver.local:8080).
   • Zero outside internet exposure: No open router ports, no Cloudflare Tunnel, and zero cloud visibility into your data.

## Auth story

1. One-Time Setup (Per Phone):
   • Family member opens https://yourdomain.com on Android Chrome.
   • Cloudflare Access intercepts them; they tap Sign in with Google (verified against your family allowlist) and install the PWA to their home screen.
   • Inside your app's "Settings" modal, they paste a simple family token (or scan a QR code you display on your computer) to save their local API key into localStorage.
2. Daily Usage (Online or Offline):
   • Because the Service Worker caches the PWA shell locally, they almost never hit Cloudflare Access again unless you push a major UI update after their 30-day session expires.
   • Whenever they are on home Wi-Fi, the PWA silently syncs deltas with your local server using Authorization: Bearer <family-member-token>.
   (Bonus: Using separate static tokens per family member on your local server still gives you clean audit logs—e.g., "Mom's phone synced 3 grocery items"—with zero external dependencies.)

## Plan

- Buy a domain
- Run choosy on cloudflare
- letsencrypt for house apis (https)
-
-
