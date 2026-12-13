# Test results

Run on 13 December 2026 on Windows 10, Node 22.24, Next.js 15.5.29, against a **local production build in placeholder-preview mode** (no Supabase project, no email provider). Browser: Microsoft Edge (Chromium) via Playwright, and Lighthouse 12.

## Summary

| Check | Result |
|---|---|
| TypeScript (`tsc --noEmit`, strict) | ✅ no errors |
| ESLint (`next/core-web-vitals`, `next/typescript`, admin-import boundary) | ✅ no errors or warnings |
| Production build (`next build`) | ✅ succeeded, 50 routes |
| Unit tests (Vitest) | ✅ 33/33 |
| Database tests (all migrations on embedded Postgres/PGlite: RLS, roles, triggers, functions) | ✅ 18/18 |
| End-to-end (Playwright, desktop 1440px + mobile 390px projects) | ✅ 45 passed, 9 skipped by design (each project skips the tests meant for the other) |
| Responsive widths 360 / 390 / 768 / 1024 / 1440 / 1920 | ✅ no horizontal overflow; correct header at each width |

## What the tests cover

**Unit:** slug generation; link safety (rejects `javascript:`, `data:`, protocol-relative and plain-`http` links); open-redirect protection after sign-in; redirect path normalisation; catalogue URL parsing and clamping; Markdown sanitising (scripts, event handlers and `javascript:` links removed; external links get `rel="noopener noreferrer"`); inquiry validation (required fields, consent, honeypot, email normalisation); attachment checks (magic bytes, type, 4 MB size); safe storage filenames; product, page and redirect validation (reserved addresses, negative measurements, admin/API redirect sources); CSV formula-injection protection; WhatsApp number normalisation.

**Database:** every migration applies cleanly. RLS stops anonymous users reading drafts, inquiries, audit logs or private media. The role permissions match the role table. The last Super Administrator cannot be removed. Audit logs cannot be changed. Category cycles and redirect loops are rejected. Search and filter functions work. Rate limiting works.

**End-to-end:** every public page returns 200 with exactly one `<h1>`, a title, no page errors and no horizontal overflow. No cart, checkout, "buy" or price text appears. Placeholder content is labelled. The custom 404 works. Product pages lead to an inquiry, not a purchase. `robots.txt` and the sitemap are served. Security headers are present. Form validation errors are accessible (`aria-invalid`). **The contact form reports honestly that it cannot receive inquiries while no database is connected, and does not show a false "thank you".** The mobile menu opens and closes with Escape. The skip link is the first focusable element. `/admin` without a database goes to the setup-required page and is `noindex`. Touch targets on the product page are at least 24px at 360px width.

## Lighthouse (measured)

Local production server, placeholder images (small generated textures; real photographs will be heavier). The **SEO** score is lower *only* because preview mode deliberately marks every page `noindex` (`is-crawlable`). That was the only failing SEO audit on every page, so it is expected to pass once real content is live, but this has **not** been measured.

**Default Lighthouse settings (simulated throttling: slow 4G, 4× CPU)**

| Page | Device | Performance | Accessibility | Best practices | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|
| / | mobile | 94 | 100 | 100 | 2.93 s | 0 | 30 ms |
| / | desktop | 100 | 100 | 100 | 0.64 s | 0 | 0 ms |
| /collections | mobile | 94 | 100 | 100 | 2.90 s | 0 | 60 ms |
| /collections | desktop | 100 | 100 | 100 | 0.70 s | 0 | 23 ms |
| /products/… | mobile | 93 | 100 | 100 | 2.95 s | 0 | 104 ms |
| /products/… | desktop | 99 | 100 | 100 | 0.79 s | 0 | 39 ms |
| /contact | mobile | 91 | 100 | 100 | 3.09 s | 0 | 143 ms |
| /contact | desktop | 100 | 100 | 100 | 0.63 s | 0 | 0 ms |
| /craftsmanship | mobile / desktop | 95 / 100 | 100 / 100 | 100 / 100 | 2.77 / 0.62 s | 0 | 84 / 4 ms |
| /faq | mobile | 95 | 100 | 100 | 2.59 s | 0 | 125 ms |
| /custom-forging | desktop | 100 | 100 | 100 | 0.65 s | 0 | 0 ms |

(/craftsmanship, /faq and /custom-forging were measured before the last font change; the others after. One mobile and one desktop run failed to start in headless Edge, so those two are missing.)

**Mobile with applied DevTools throttling** (the network and CPU are really slowed rather than modelled):

| Page | Performance | LCP | CLS | TBT |
|---|---|---|---|---|
| / | 96 | 2.24 s | 0 | 62 ms |
| /products/… | 96 | 2.21 s | 0 | 57 ms |
| /contact | 96 | 2.10 s | 0 | 137 ms |

### Honest reading against the targets

- **Accessibility 100, Best Practices 100, CLS 0** on every page measured. ✅
- **Desktop Performance 99–100, LCP under 0.8s.** ✅
- **Mobile Performance 91–95 with simulated throttling**, so the 95+ target is met on some pages and not others. Mobile **LCP is 2.6–3.1s simulated** (over the 2.5s target) but **2.1–2.2s with applied throttling** (under target). Speed Index equals first paint (1.7s), meaning the page is visually complete at first paint. The simulated LCP is a model estimate that counts the font and JavaScript downloads finishing before LCP.
- **INP** cannot be measured in a lab. Total Blocking Time (its lab proxy) is 0–143 ms. Measure real INP with Vercel Speed Insights or Search Console's Core Web Vitals report after launch.
- These numbers come from a local server with placeholder images. **Re-measure on the live domain with real photography** before quoting any score.

### Fixes made because of these measurements

Bronze-on-iron text failed contrast (2.76:1), so it was changed to sandstone. The collections page had a heading-order gap, so a visually hidden `<h2>` was added. The desktop menu chevron was a partly obscured 20px target and was enlarged. The favicon was missing (a 404 console error), so an icon was added. Next.js was streaming `<meta description>` outside `<head>` on dynamic pages, so metadata is now always in `<head>`. The hero text's fade-in was delaying LCP and was removed. The body font now uses `display: optional`. Breadcrumb links were 19px tall and are now at least 24px.

## Not tested (requires external services)

Admin sign-in, invitations, MFA, every admin save/publish/upload action, Storage uploads and image processing against a live Supabase project, Resend delivery, the inquiry pipeline with a database, scheduled publishing, and Google Analytics consent loading. The server code paths are type-checked and linted, and the database rules are tested on embedded Postgres, but these flows have **not** been run end to end. Test them after following SETUP.md, using a test inbox (never real customer addresses).
