# Deployment

## Vercel

1. Push the project to a Git repository (GitHub, GitLab or Bitbucket). `.env.local` is git-ignored; keep it that way.
2. In Vercel, choose **Add New → Project** and import the repository. The framework preset is detected as Next.js.
3. Add every variable from [SETUP.md §2](SETUP.md#2-environment-variables) under **Settings → Environment Variables**. Mark `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY` and `ANALYTICS_SALT` as **Sensitive**. Leave `FORGED_LORE_PREVIEW_CONTENT` unset or `false`.
4. Deploy. Uploads go straight from the browser to Supabase Storage, so Vercel's 4.5 MB request limit does not affect product images. Inquiry attachments are limited to 4 MB for this reason.

Any Node.js 20+ host also works: run `npm ci`, `npm run build` and `npm start`.

## Domain

1. In Vercel, open **Settings → Domains** and add `forgedlore.com` and `www.forgedlore.com`, choosing one as primary (the other redirects).
2. Add the DNS records Vercel shows at your registrar.
3. Update `NEXT_PUBLIC_SITE_URL`, the Supabase **Site URL** and the **Redirect URLs** to the final domain, then redeploy.

## Google Search Console

1. Add a **URL-prefix** property for `https://www.your-domain`.
2. Choose **HTML tag** verification and copy only the `content` value into **Admin → SEO Manager → Google site verification**. Save, then press **Verify** in Search Console.
3. Submit `https://www.your-domain/sitemap.xml`. The sitemap lists published products, collections and pages, and updates automatically.

## Analytics

- **Built-in (on by default):** cookieless, first-party page-view counting, with visitor IPs hashed using `ANALYTICS_SALT`. No consent banner is required for it. Results appear in **Admin → Analytics**.
- **Google Analytics 4 (optional):** enter the Measurement ID (`G-…`) in **Admin → Website Settings → Analytics**. GA loads only after a visitor accepts the consent banner. Update the privacy policy page if you enable it.

## Backups

The portal **cannot** confirm that backups are running. Please set them up and check them yourself:

- **Database:** Supabase Pro and higher plans take daily backups (Point-in-Time Recovery is a paid add-on). The free plan does not include downloadable backups. Check **Database → Backups**. For an independent copy, run `pg_dump` with your database connection string on a schedule.
- **Image files** in Storage are **not** included in database backups. Keep the original photographs elsewhere, or copy the buckets periodically (for example with `npx supabase storage cp` or rclone's S3 support).
- **Content export:** **Admin → Backup & Recovery** downloads a JSON export of all content, plus CSV files. Do this before major changes.
- **Test a restore** at least once, into a separate Supabase project.

## Go-live checklist

- [ ] Migrations applied; sign-ups disabled; redirect URLs set
- [ ] First Super Administrator invited and two-step verification turned on
- [ ] Custom SMTP set up in Supabase Auth; Resend domain verified; a test inquiry received
- [ ] Placeholder products and images replaced with real ones (placeholders are labelled "Placeholder")
- [ ] Business details, social links and the privacy policy reviewed in the admin
- [ ] `FORGED_LORE_PREVIEW_CONTENT` is not `true`
- [ ] Domain connected; `NEXT_PUBLIC_SITE_URL` final; Search Console verified; sitemap submitted
- [ ] Lighthouse run against the live domain with real photographs (see TEST-RESULTS.md)
- [ ] Database backups confirmed on your Supabase plan
