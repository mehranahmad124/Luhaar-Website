# Setup

You need: Node.js 20 or newer, a Supabase account (the free tier is enough to start), and optionally a Resend account for email.

## 1. Create the Supabase project

1. Create a project at https://supabase.com. Choose the region closest to most visitors.
2. In **Project Settings → API**, copy the **Project URL**, the **anon public** key and the **service_role** key.

## 2. Environment variables

Copy `.env.example` to `.env.local` and fill it in:

| Variable | Where it is used | Notes |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | canonical URLs, sitemap, email links | e.g. `https://www.forgedlore.com`, with no trailing slash |
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | browser and server | safe to expose; access is limited by RLS |
| `SUPABASE_SERVICE_ROLE_KEY` | **server only** | invitations, inquiry storage, audit log, exports. Never prefix it with `NEXT_PUBLIC_`, and never commit it. |
| `EMAIL_PROVIDER` | `log` or `resend` | `log` only prints to the server log; nothing is delivered |
| `RESEND_API_KEY`, `EMAIL_FROM` | Resend | `EMAIL_FROM` must use a domain verified in Resend |
| `ANALYTICS_SALT` | hashing visitor IPs (analytics, rate limits) | a long random string; generate one with the command in `.env.example` |
| `FORGED_LORE_PREVIEW_CONTENT` | placeholder preview | must be `false` in production |

## 3. Apply the database migrations

The four files in `supabase/migrations/` create the schema, RLS policies, storage buckets (`media` public; `media-originals` and `inquiry-files` private), functions and the initial page/settings content. Use either method:

**Supabase CLI** (recommended):

```powershell
npx supabase login
```

```powershell
npx supabase link --project-ref YOUR_PROJECT_REF
```

```powershell
npx supabase db push
```

**Dashboard:** open **SQL Editor** and run each file in name order.

The migrations were verified by applying them to an embedded Postgres in the test suite (`tests/db`). They have **not** yet been applied to a live Supabase project.

## 4. Auth settings (important)

In **Authentication → Sign In / Providers**:

- **Turn off "Allow new users to sign up".** Staff are added only by invitation, so public admin registration must stay disabled.
- Keep **Email** enabled. **Confirm email** may stay on.

In **Authentication → URL Configuration**:

- **Site URL:** your `NEXT_PUBLIC_SITE_URL`
- **Redirect URLs:** add `https://YOUR-DOMAIN/admin/auth/callback` (and `http://localhost:3000/admin/auth/callback` for development)

In **Authentication → Multi-Factor**: make sure TOTP is enabled, so staff can turn on two-step verification from **My account**.

In **Authentication → Emails → SMTP Settings**: configure custom SMTP (Resend provides SMTP credentials). Supabase's built-in sender is heavily rate-limited, so invitation and password emails may not arrive without it.

## 5. Create the first Super Administrator

```powershell
npm run admin:create -- --email owner@example.com --name "Owner Name"
```

This sends a Supabase invitation. The person opens the link and chooses their own password. No password is created, printed or stored by the script. It refuses to run once a Super Administrator exists. Add everyone else from **Admin → Users & Permissions**.

## 6. Email (Resend)

1. Create a Resend account and add your domain (for example `forgedlore.com`). Add the DNS records Resend shows (SPF, DKIM) and wait until the domain is **Verified**.
2. Set `EMAIL_PROVIDER=resend`, `RESEND_API_KEY=…` and `EMAIL_FROM="Forged Lore <inquiries@your-domain>"`.
3. In **Admin → Website Settings → Inquiries**, set the address that should receive new-inquiry notifications.

Each email's delivery outcome is recorded (`sent`, `failed`, `not_configured`). The admin dashboard warns when email is not configured or a notification failed. The site never reports an email as sent unless the provider accepted it.

## 7. Run

```powershell
npm run dev
```

Sign in at http://localhost:3000/admin.
