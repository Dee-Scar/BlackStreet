# Going live with Firebase

The web app runs in two modes:

| Mode | When | What happens |
|---|---|---|
| **Demo** | no `VITE_FIREBASE_*` values | The original simulated prototype. No backend. |
| **Live** | `VITE_FIREBASE_*` set (or `VITE_USE_EMULATORS=1`) | Real accounts, wallet ledger, bills, KYC, posts and messages on Firebase. |

In live mode, P2P escrow, FX trades, crypto trading, gift cards, agent funding and paid memberships show **Coming soon**. They need a licensed escrow or custody partner first.

## 0. Free plan first (no card needed)

You can go live on the free **Spark** plan today:

1. In the console, open **Build → Authentication → Get started** and enable **Email/Password** and **Google**.
2. Open **Build → Firestore Database → Create database** (location `europe-west1` or `eur3`, production mode).
3. Register a web app and put its config in `web/.env.local` with `VITE_FIREBASE_PLAN=spark`.
4. Deploy only the database rules: `firebase deploy --only firestore`.

Sign-up, login, profiles, @handles, community posts and real messaging then work. Deposits, transfers, withdrawals, bills, photo uploads, ID checks and 2FA show *Coming soon*. When you move to Blaze, remove `VITE_FIREBASE_PLAN` and follow the steps below. The data carries over.

## 1. Create the project

1. Go to [console.firebase.google.com](https://console.firebase.google.com) and create a project, for example `blackstreet-prod`.
2. Upgrade it to the **Blaze** plan. Cloud Functions and outbound calls to Paystack, VTpass and Dojah require it.
3. Under **Build → Authentication → Sign-in method**, enable **Email/Password** and **Google**.
4. Under **Authentication → Settings**, upgrade to **Identity Platform**, then enable **Multi-factor → TOTP**. The 2FA authenticator-app switch needs this.
5. Under **Build → Firestore Database**, create the database in production mode, location `eur3` or `europe-west1`.
6. Under **Build → Storage**, get started using the same location.
7. Under **Project settings → Your apps**, add a **Web app** and copy its config.

## 2. Connect this repo

Install the CLI and log in:

```bash
npm i -g firebase-tools
firebase login
firebase use --add            # pick your project, alias it "default"
```

Then copy `web/.env.example` to `web/.env.local` and paste in the web-app config.

## 3. Provider keys (secrets)

Start with **test/sandbox keys**. Swap in live keys when each provider approves your business.

```bash
firebase functions:secrets:set PAYSTACK_SECRET_KEY   # sk_test_… then sk_live_…
firebase functions:secrets:set VTPASS_API_KEY
firebase functions:secrets:set VTPASS_SECRET_KEY
firebase functions:secrets:set VTPASS_PUBLIC_KEY
firebase functions:secrets:set DOJAH_APP_ID
firebase functions:secrets:set DOJAH_SECRET_KEY
```

`VTPASS_ENV` and `DOJAH_ENV` default to `sandbox`. To switch to live, create `functions/.env.<project-id>` containing:

```
VTPASS_ENV=live
DOJAH_ENV=live
```

## 4. Deploy

```bash
firebase deploy --only firestore,storage,functions
```

Then, in the **Paystack dashboard → Settings → API Keys & Webhooks**, set the webhook URL to:

```
https://europe-west1-<project-id>.cloudfunctions.net/paystackWebhook
```

## 5. Host the web app (Vercel)

Add the same `VITE_FIREBASE_*` variables in Vercel under **Project → Settings → Environment Variables**, then redeploy. Then add your Vercel domain under **Firebase → Authentication → Settings → Authorized domains**.

## Local testing (no real project)

```bash
cd functions && npm run build && cd ..
npx firebase-tools@13 emulators:start --project demo-blackstreet   # v13 works with Java 17
# in another terminal:
cd web && VITE_USE_EMULATORS=1 npm run dev
```

With empty keys in `functions/.secret.local`, the emulator uses built-in mock providers. In production, a missing key fails loudly instead.
