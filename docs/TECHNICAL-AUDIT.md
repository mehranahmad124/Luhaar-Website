# Technical audit — December 2026

A review of the public Craftvik website, area by area: what is in place, what was added in this
pass, and what is left as a recommendation. "Added" items are in the code now.

## 1. Search engine optimisation (SEO)

**In place**
- Every page has its own title, description and canonical URL (`src/lib/seo/metadata.ts`), editable per product, collection and page in admin.
- Open Graph and Twitter card tags with a share image, so links look right in WhatsApp, Facebook, LinkedIn and X.
- `sitemap.xml` (published, indexable products, collections and pages) and `robots.txt` (blocks `/admin`, `/api/`, `/search`).
- Filtered or searched catalogue URLs, `/search`, `/compare` and `/inquiry-list` are `noindex`, so thin duplicate pages stay out of Google.
- Old URLs redirect permanently when a slug changes (admin redirects).
- Titles and meta tags are rendered in `<head>` for every client, including bots that do not run JavaScript.

**Structured data (schema.org)**
- In place: `Organization` (every page), `BreadcrumbList` (every page with breadcrumbs), `Product` (product pages), `FAQPage` (FAQ).
- **Added:** `WebSite` on the home page — helps Google show "Craftvik" as the site name above results.
- **Added:** `ItemList` on collection pages — lists the pieces shown, in order.

**Recommendations**
- `Product` data has no price or reviews, because the site does not sell online. Google Search Console may report "Either offers, review or aggregateRating should be specified" for product snippets. This is a warning, not a penalty; it would only go away if prices or genuine reviews were published.
- Product images are not listed in the sitemap. Google finds them through the product pages and their structured data. Adding them would mean one large image lookup per sitemap build, so it was left out.
- After deploying, submit `https://craftvik.com/sitemap.xml` in Google Search Console and check the "Enhancements" reports.

## 2. Performance

**In place**
- Pages are pre-rendered and cached (ISR, revalidated every 15 minutes), and refreshed instantly when admin saves a change.
- Images are served by `next/image` as AVIF/WebP at the right size for each screen, with a 30-day cache.
- Fonts are self-hosted (no request to Google Fonts); body text uses `display: optional` and metric-matched fallbacks to avoid layout shift.
- The first product images load with high priority; the rest load lazily.
- Shared JavaScript is about 103 kB; product pages about 154 kB in total on first load (production build, December 2026).

**Recommendation**
- Run PageSpeed Insights (pagespeed.web.dev) on the live home, collection and product pages after each larger content change, especially after uploading very large hero images.

## 3. Security

**In place**
- Security headers on every response: Content Security Policy, HSTS (2 years, preload), `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy` (`next.config.ts`).
- Admin portal: Supabase sign-in, optional two-factor (MFA), role permissions checked again on the server for every page and action, `noindex` and `no-store` on all admin pages.
- Database access is limited by Row Level Security; the public site uses the read-only public key; the service key never reaches the browser.
- Inquiry form: rate limited (5 per 10 minutes per visitor), honeypot field and minimum fill time against spam bots, file type checked by content (not just extension), size limited.
- Markdown content is sanitised before it is shown.

**Added**
- `/.well-known/security.txt` (RFC 9116): tells security researchers to report problems to the business email. Its expiry date renews automatically.

**Recommendation**
- The Content Security Policy allows inline scripts (`'unsafe-inline'`) because statically cached pages cannot carry per-request nonces. This is a known trade-off; moving to nonces would make every page render per request and slower.

## 4. Mobile and installability

**In place**
- Responsive layouts tested at phone, tablet and desktop widths; a sticky Inquire bar on phones; swipeable product photos.

**Added**
- Web app manifest (`/manifest.webmanifest`): name, colours and shortcuts (Collections, Inquiry list, Contact) for "Add to Home Screen".
- Home-screen icons made from the Craftvik emblem: 192 px and 512 px, a maskable icon for Android, and a 180 px Apple touch icon for iPhone.

**Not added**
- No offline mode (service worker). Product information should always be current, and a cached copy could show withdrawn pieces.

## 5. Accessibility

**In place**
- "Skip to content" link, landmarks (`header`, `main`, `nav`, `footer`), labelled breadcrumbs and pagination.
- Buttons and links have accessible names; icon-only buttons are labelled; live regions announce copy and share results.
- Keyboard support: the image viewer works with the arrow keys and Escape, and the `/` key opens search.
- Animations respect "reduce motion"; tap targets are at least 40–44 px.
- The language is declared (`lang="en"`).

## 6. Reliability and error handling

**In place**
- Friendly 404 page (marked `noindex`) and a page-level error screen with "Try again".
- Inquiries are stored even if the email service fails, and delivery status is visible in admin.

**Added**
- `global-error.tsx`: if the site's outer layout itself fails, visitors see a branded "Something went wrong" page with a retry button instead of a blank screen.

## 7. Privacy and analytics

**In place**
- First-party page-view counting without cookies; Google Analytics loads only after consent.
- Visitor tools (inquiry list, recently viewed, unit choice, saved form drafts) are stored only in the visitor's own browser.

## 8. Code quality and testing

- TypeScript, ESLint, 74 unit and database-migration tests (Vitest), and Playwright end-to-end tests for the public site.
- Run `npm run check` before each deployment; the production build (`npm run build`) passes.
