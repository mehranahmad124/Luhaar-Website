# Remaining external configuration

Everything below needs the owner's accounts, decisions or business information. None of it could be done or verified during development, and none of it is claimed to be working yet.

## Accounts and infrastructure

| Item | Status | Guide |
|---|---|---|
| Supabase project created, migrations applied | **Not done.** Migrations verified only on an embedded test database | SETUP.md §1–3 |
| Supabase Auth: sign-ups disabled, redirect URLs, TOTP enabled | **Not done** | SETUP.md §4 |
| Custom SMTP for Supabase Auth emails (invitations, password resets) | **Not done** | SETUP.md §4 |
| First Super Administrator invited | **Not done** | SETUP.md §5 |
| Resend account, verified sending domain, `RESEND_API_KEY`, `EMAIL_FROM` | **Not done.** Email delivery has not been tested against a real provider | SETUP.md §6 |
| Inquiry notification recipient (Admin → Website Settings → Inquiries) | **Not set** | |
| Vercel project and environment variables | **Not done** | DEPLOYMENT.md |
| Domain and DNS | **Not done** | DEPLOYMENT.md |
| Google Search Console verification and sitemap submission | **Not done** | DEPLOYMENT.md |
| Google Analytics 4 (optional) | **Not configured.** Loads only after visitor consent once an ID is entered | DEPLOYMENT.md |
| Database backups (Supabase plan / `pg_dump` schedule) and storage file backups | **Not configured or verified** | DEPLOYMENT.md → Backups |
| Lighthouse / Core Web Vitals on the live domain with real photographs | **Not measured.** Local results are in TEST-RESULTS.md | |

## Business information to provide (Admin → Website Settings, Pages)

The initial content uses only the facts in the brief (name, Sialkot location, email, tagline, product types). The following were **left blank on purpose** rather than invented:

- Phone / WhatsApp number, street address, business hours
- Social media profile links
- Year established, team size, production capacity, export markets, certifications. Add these only if you want them stated, and only if accurate.
- Real product entries, measurements, materials and photographs (the database starts with **no products**)
- Customer testimonials (none are shown; add only genuine ones with permission)
- Logo and favicon files (a simple text wordmark and a generic "F" icon are used until you upload them)
- Review of the **Privacy Policy** text by someone responsible for compliance in your markets (it describes what the site actually collects, but it is not legal advice)
- Custom forging process details: lead times, minimum quantities and the information you need from buyers

## Optional improvements

- Make the `/admin` path reachable only via an allow-listed IP or Vercel password protection, if staff work from fixed locations.
- Add Supabase scheduled jobs to purge spam inquiries and old analytics rows after a retention period you choose.
- Ask all staff to turn on two-step verification (My account).
