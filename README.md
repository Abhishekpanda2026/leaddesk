# LeadDesk

Multi-tenant lead management SaaS for local Indian businesses (coaching institutes first, adaptable to clinics, gyms, and shops).

Leads from ads and forms land in a mobile-first dashboard, trigger instant WhatsApp alerts to the business owner and auto-replies to the student, and let the team call or WhatsApp leads with one tap across statuses (`New`, `Called`, `Demo booked`, `Admitted`, `Lost`).

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, TypeScript, Turbopack, Cache Components)
- **Styling:** Tailwind CSS v4 + shadcn/ui + Lucide icons
- **Database & Auth:** Supabase (Postgres, Auth, `@supabase/ssr`, Row Level Security)
- **Validation:** Zod
- **Email:** Gmail SMTP (`nodemailer`) behind an `EmailProvider` abstraction
- **Hosting & Cron:** Vercel

---

## Roles & Multi-Tenancy

- `super_admin` — manages all client tenants, plans, features, demo requests, and impersonation at `/admin`
- `owner` — manages business settings, WhatsApp alerts, staff logins, messages log, reports, and leads at `/app/*`
- `staff` — views, calls, WhatsApps, updates, and adds leads within their own tenant only

Every business table carries `tenant_id` and enforces Row Level Security (`RLS`) via `current_tenant_id()`, `is_super_admin()`, and `is_tenant_owner()`. The Supabase `SUPABASE_SERVICE_ROLE_KEY` is strictly server-only (`src/lib/supabase/admin.ts` imports `'server-only'`) and is never exposed to client bundles.

---

## Local Setup

1. **Install dependencies:**
   ```powershell
   npm install
   ```

2. **Create `.env.local`:**
   ```powershell
   Copy-Item .env.example .env.local
   ```
   Fill in your Supabase project URL, anon/publishable key, service role/secret key, `CRON_SECRET`, and `SUPER_ADMIN_*` credentials.

3. **Apply Supabase SQL migrations** (in order, via **Supabase Dashboard → SQL Editor** or `supabase db push`):
   1. `supabase/migrations/001_init.sql` — core tables, indexes, triggers, helper functions, RLS policies, grants
   2. `supabase/migrations/002_grants.sql` — role grants (included in `001_init.sql`, safe to run independently if upgrading)
   3. `supabase/migrations/003_demo_support.sql` — `demo_magic_tokens` and `demo_page_events`
   4. `supabase/migrations/004_admin_audit_logs.sql` — `tenants.plan_expires_at` and `audit_logs`
   5. `supabase/migrations/005_reports.sql` — weekly `reports` snapshot table
   6. `supabase/migrations/006_email_logs.sql` — `email_logs` table with `super_admin`-only RLS

4. **Seed your Super Admin account:**
   ```powershell
   npm run seed:super-admin
   ```

5. **Run the development server:**
   ```powershell
   npm run dev
   ```
   Open `http://localhost:3000/login` (or `http://localhost:3000/demo` for the 7-day self-serve demo).

---

## Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase public anon / publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | **Server-only** Supabase service role / secret key (never prefix with `NEXT_PUBLIC_`) |
| `APP_URL` | Yes | Canonical base URL (e.g. `http://localhost:3000` or `https://app.yourdomain.com`) |
| `CRON_SECRET` | Yes | Random secret protecting `/api/cron/*` and signing tokens |
| `GMAIL_USER` | Optional | Your Gmail address (falls back to console logging in dev if unset) |
| `GMAIL_APP_PASSWORD` | Optional | 16-character Google App Password (never use your normal Gmail password) |
| `EMAIL_FROM_NAME` | Optional | Sender display name (defaults to `LeadDesk`) |
| `WHATSAPP_PROVIDER` | Yes | `mock` (default, writes to `message_logs`) or `cloud` |
| `WHATSAPP_TOKEN` | Cloud only | Meta WhatsApp Cloud API permanent System User token |
| `WHATSAPP_PHONE_ID` | Cloud only | Meta WhatsApp Business Phone Number ID |
| `VERIFY_TOKEN` | Optional | Meta Lead Ads webhook verification token (`/api/webhooks/meta`) |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Optional | Cloudflare Turnstile site key for `/demo` |
| `TURNSTILE_SECRET_KEY` | Optional | Cloudflare Turnstile secret key |
| `SUPER_ADMIN_EMAIL` | Seed only | Email for `npm run seed:super-admin` |
| `SUPER_ADMIN_PASSWORD` | Seed only | Password (min 8 chars) for `npm run seed:super-admin` |
| `SUPER_ADMIN_NAME` | Seed only | Display name for `super_admin` profile |

---

## Security & RLS Verification

Run the automated tenant-isolation test against your Supabase project:

```powershell
npm run test:rls
```

This creates two temporary tenants (`Tenant A` and `Tenant B`), signs in as `Owner A` with the public anon key, proves `Owner A` cannot read, insert, or update `Tenant B`'s leads or read `demo_requests`, verifies unauthenticated `anon` access is blocked, and cleans up all test rows afterward.

Other checks:
```powershell
npx tsc --noEmit
npm run lint
npm run build
```

---

## Cron Jobs (`vercel.json` + GitHub Actions)

Vercel Hobby allows up to 2 crons running at most once per day, so `vercel.json` runs the daily/weekly jobs and GitHub Actions (`.github/workflows/stale-leads-cron.yml`) runs the 10-minute stale-leads job for free:

| Endpoint | Runner | Schedule (UTC) | IST Equivalent | Purpose |
| --- | --- | --- | --- | --- |
| `/api/cron/weekly-report` | Vercel Cron | `30 3 * * 1` | Mondays 9:00 AM IST | Saves weekly metrics snapshot in `reports` and sends `weekly_report` WhatsApp summary |
| `/api/cron/demo-maintenance` | Vercel Cron | `30 18 * * *` | Daily 12:00 AM IST | Expires ended 7-day demos and refreshes demo sample data older than 24 hours |
| `/api/cron/stale-leads` | GitHub Actions | `*/10 * * * *` | Every 10 minutes | Sends one grouped WhatsApp reminder per tenant for `new` leads > 20 min old without a prior reminder |

To enable the 10-minute GitHub Actions cron, add `APP_URL` (your deployed Vercel URL) and `CRON_SECRET` under **GitHub Repo → Settings → Secrets and variables → Actions**.

Manual local testing (`curl.exe` in PowerShell):
```powershell
curl.exe -H "Authorization: Bearer <CRON_SECRET>" "http://localhost:3000/api/cron/stale-leads"
curl.exe -H "Authorization: Bearer <CRON_SECRET>" "http://localhost:3000/api/cron/weekly-report?force=1"
curl.exe -H "Authorization: Bearer <CRON_SECRET>" "http://localhost:3000/api/cron/demo-maintenance"
```

---

## Switching WhatsApp from Mock to Real Cloud API

1. Create and verify a **Meta Business Portfolio** and add the **WhatsApp** product in Meta for Developers.
2. Register a dedicated business phone number and copy its **Phone Number ID**.
3. Create a **System User** in Meta Business Settings with `whatsapp_business_messaging` permission and generate a **permanent access token**.
4. Submit all 4 Utility templates listed in [docs/whatsapp-templates.md](docs/whatsapp-templates.md) (`new_lead_alert`, `lead_auto_reply`, `stale_lead_reminder`, `weekly_report`) in **WhatsApp Manager → Message Templates** and wait for approval.
5. Set these environment variables in `.env.local` (or Vercel Project Settings):
   ```env
   WHATSAPP_PROVIDER=cloud
   WHATSAPP_TOKEN=<permanent-system-user-token>
   WHATSAPP_PHONE_ID=<phone-number-id>
   ```
6. Send a test alert from `/app/settings` and verify delivery in `/app/messages`.

---

## Email Setup (Gmail SMTP)

LeadDesk uses Gmail SMTP via `nodemailer` (`src/lib/email/`) for low-volume transactional emails (demo credentials, client welcomes, staff invites, and password resets).

### How to Create a Gmail App Password
1. Open your Google Account → **Security** → enable **2-Step Verification** if it is not already on.
2. Search for **App passwords** (or open `https://myaccount.google.com/apppasswords`).
3. Enter an app name such as `LeadDesk` and click **Create**.
4. Copy the 16-character App Password (spaces can be removed) and set in `.env.local` (and Vercel):
   ```env
   GMAIL_USER=your-email@gmail.com
   GMAIL_APP_PASSWORD=xxxx xxxx xxxx xxxx
   EMAIL_FROM_NAME="LeadDesk"
   ```

> **Low-Volume Note:** Gmail SMTP is intended only for low-volume transactional use (Google enforces strict daily sending caps on standard accounts). LeadDesk stops sending at **400 emails per day** (`Daily Gmail limit protection`) and warns on `/admin` starting at 320/day.

### Switching to Another Email Provider Later
1. Implement `EmailProvider` (`send({ to, subject, html, text })`) in a new file under `src/lib/email/` (for example, AWS SES, Postmark, or another provider).
2. Update `getEmailProvider()` in `src/lib/email/index.ts` to return your new provider. All call sites (`/api/demo`, `/admin`, `/app/settings`) use `sendEmail()` and require no changes.
