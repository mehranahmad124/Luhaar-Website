# Forged Lore — website and admin portal

Informational catalogue website for **Forged Lore** (hand-forged iron products, Sialkot, Pakistan) with a private administration portal.

**Not e-commerce.** There are no carts, checkout, payments, prices, customer accounts, orders, shipping, stock or discounts. Visitors browse the catalogue and send inquiries.

| | |
|---|---|
| Framework | Next.js 15 (App Router, React Server Components, Server Actions), React 19, strict TypeScript |
| Styling | Tailwind CSS 4, locally hosted fonts (Cormorant Garamond, Cinzel, Inter via `next/font`) |
| Data | Supabase: Postgres with Row Level Security, Auth (email + optional TOTP two-step), Storage |
| Forms | React Hook Form + Zod (the same schemas validate in the browser and on the server) |
| Email | Resend (REST), or a `log` provider for development |
| Charts | Recharts (admin analytics) |
| Tests | Vitest (unit + database tests on embedded Postgres via PGlite), Playwright (end-to-end) |
| Hosting | Vercel (or any Node 20+ host) |

## Quick start (no database: design preview)

```powershell
npm install
copy .env.example .env.local
```

In `.env.local` set `FORGED_LORE_PREVIEW_CONTENT=true`, then run:

```powershell
npm run dev
```

Open http://localhost:3000. The public site renders **clearly labelled placeholder content**, every page is marked `noindex`, and the contact form honestly reports that inquiries cannot be received yet. `/admin` shows a "setup required" page.

For the real site, follow [docs/SETUP.md](docs/SETUP.md) and then [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server on port 3000 (writes to `.next-dev`) |
| `npm run build` / `npm start` | Production build and server |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint (Next.js core-web-vitals + TypeScript rules) |
| `npm test` | Unit tests and database tests (all migrations applied to an in-memory Postgres) |
| `npm run test:e2e` | Playwright against a production build in preview mode (run `npm run build` first; set `PW_CHANNEL=msedge` or `chrome` to use an installed browser) |
| `npm run admin:create -- --email you@example.com --name "Your Name"` | Invite the first Super Administrator |

## Documentation

- [docs/SETUP.md](docs/SETUP.md): Supabase project, migrations, auth settings, first administrator, email, environment variables
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md): Vercel, domain, Search Console, analytics, backups, go-live checklist
- [docs/ADMIN-MANUAL.md](docs/ADMIN-MANUAL.md): how to use every admin module, and what each role can do
- [docs/PRODUCT-AND-IMAGE-GUIDE.md](docs/PRODUCT-AND-IMAGE-GUIDE.md): writing product entries, photography and image requirements
- [docs/TEST-RESULTS.md](docs/TEST-RESULTS.md): what was tested, how, and the measured results
- [docs/REMAINING-CONFIGURATION.md](docs/REMAINING-CONFIGURATION.md): everything that still needs the owner's accounts or business information

## Project layout

```
src/app/(site)/        public pages (/, /about, /collections, /products/[slug], /contact, …, custom pages)
src/app/(site)/preview staff-only draft previews (noindex)
src/app/admin/         admin portal (login, 14 modules, CSV/JSON export route)
src/app/api/           inquiry submission and first-party analytics beacon
src/components/public  public UI      src/components/admin  admin UI (never imported by public code; lint-enforced)
src/lib/data           public data access (Supabase, cached + tag-revalidated; preview placeholder source)
src/lib/admin          server actions, permission checks, audit logging, CSV
src/lib/auth           sessions, roles and permissions
supabase/migrations    schema, RLS policies, storage buckets, functions, initial content
tests/                 unit, database and end-to-end tests
```

## Security summary

- Public admin registration is impossible: Supabase sign-ups must be disabled, and staff are added only by invitation from a Super Administrator.
- Roles (Super Administrator, Content Manager, Inquiry Manager, Viewer) are enforced in the UI, in every server action and route (`authorize(permission)`), and in Postgres RLS (`has_permission()`).
- The service-role key is imported only from `server-only` modules and is never sent to the browser.
- Customer attachments are stored in a private bucket, downloaded only through short-lived signed URLs, and every download is recorded in the audit log.
- Inquiries are protected by a honeypot field, a minimum fill time, file magic-byte checks and database-backed rate limiting.
- Content Security Policy, HSTS, `nosniff`, a strict referrer policy and same-origin framing are set in `next.config.ts`.
- Audit log entries cannot be edited or deleted (a database trigger enforces this). Passwords, tokens and message bodies are never logged.
