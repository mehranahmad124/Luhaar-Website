# Admin manual

Sign in at **/admin** with the email and password you chose from your invitation. If you turned on two-step verification, you will also be asked for the 6-digit code from your authenticator app. Use **Forgot password** on the sign-in page if needed.

## Roles

| Module | Super Administrator | Content Manager | Inquiry Manager | Viewer |
|---|---|---|---|---|
| Dashboard | ✔ | ✔ | ✔ | ✔ |
| Products, Categories | edit, publish, delete | edit, publish, delete | view | view |
| Media Library | edit, delete | edit, delete | — | view |
| Customer Inquiries | full, export | — | full, export | — |
| Homepage, Website Pages, Navigation | edit | edit | — | view |
| SEO Manager | edit | edit | — | view |
| Analytics | ✔ | ✔ | — | ✔ |
| Users & Permissions, Website Settings, Activity Logs, Backup & Recovery | ✔ | — | — | — |

The database enforces the same rules, so hiding a button is never the only protection. The last active Super Administrator cannot be demoted or disabled.

## Everyday tips

- **Save:** press **Ctrl+S** in any editor. Product drafts are also backed up in your browser; if your connection drops, you will be offered the unsaved version next time.
- **Conflicts:** if someone else saved the same product or page after you opened it, you will be asked to reload rather than overwrite their work.
- **Leaving with unsaved changes** asks for confirmation.
- **Deleting** moves items to the trash (**Backup & Recovery**), where they can be restored. Permanent deletion asks you to type `DELETE`.
- **Search** (top bar) finds products, references, pages, images and, if you have access, inquiries.

## Dashboard

Shows inquiry counts, unread inquiries, recent changes, 30-day page views and quick actions. A yellow warning appears if email delivery is not configured or a notification email failed.

## Products

- **New product:** name, product reference (SKU, for example `FL-BR-014`), main collection, short and full description, specifications and images. The web address (slug) is generated from the name; you can edit it.
- **Specifications:** the fields offered depend on the collection (for example blade length for knives, ring size for rings). Manage the available fields under **Products → Specification fields**. Measurements accept mm/cm/in and g/kg. Leave a field empty rather than guessing. Never enter a measurement or material you have not confirmed.
- **Images:** add from the Media Library or upload new ones. Drag to reorder (or use the arrow buttons). The first image is the main image. Every image needs **alt text**: a short description of what is visible.
- **Status:** *Draft* (not public), *Published*, or *Archived*. Set a future **publish date** to schedule. Scheduled products appear within about 15 minutes of that time.
- **Preview** opens the product exactly as it will look, before publishing. Previews are visible only to signed-in staff.
- **SEO:** optional custom title and description, with a Google preview. Changing a published product's slug creates a 301 redirect automatically (if enabled in SEO settings).
- **Import / export:** **Products → Import** accepts a CSV (download the template first). Rows are checked and shown before anything is saved. **Export** downloads all products as CSV.

## Categories

Create collections and sub-collections, set a cover image and description, and drag to reorder. A category that still has products or sub-collections cannot be deleted until you choose where to move them.

## Media Library

Upload JPG, PNG, WebP or AVIF images (up to 25 MB each). The site automatically creates an optimised WebP copy (up to 2560 px wide) and a thumbnail, and keeps the original privately. Click an image to edit its alt text, title and folder, set the **focal point** (the part kept when cropped), replace the file, download the original, or see where it is used. Images in use cannot be deleted. Use the **Missing alt text** filter to find images that need descriptions.

## Customer Inquiries

- Filter by status, type, country, date or unread. Spam is hidden unless you choose to show it.
- Open an inquiry to see the message, product and quantity, and any attachment. Attachment links expire after 2 minutes, and every download is logged.
- **Status:** New → In progress → Replied → Closed (or Spam). **Assign** an inquiry to a colleague, and add **internal notes**, which the customer never sees.
- **Reply** sends an email from the site (requires Resend). If sending fails, the reply is saved with status *failed* and the inquiry is **not** marked as replied. If you replied from your own mailbox, use **Log external reply** to keep the record complete.
- **Export** downloads filtered inquiries as CSV. It contains personal data, so store it securely and delete it when no longer needed.

## Homepage

Turn sections on or off, reorder them, and edit their text, buttons, images and chosen collections or products. **Save draft** keeps your work private. **Preview** shows the draft at desktop or phone width. **Publish** makes it live, and each publish is kept in **History**, where any earlier version can be restored.

## Website Pages

Edit About, Craftsmanship, Custom Forging, FAQ, Contact and Privacy Policy, and create new pages (for example `/guides/ring-sizes`). Text uses simple formatting (headings, bold, lists, links) with a live preview. Every save is kept in **Version history**. Core pages cannot be deleted, and their addresses are fixed.

## Navigation Menus

Edit the main menu and footer menu (two levels), and choose **Category dropdown** to list collections automatically. Links must be site paths (`/about`), `https://` addresses, `mailto:` or `tel:`. Social media links are edited here too.

## SEO Manager

Default title pattern, description and share image; Google site verification; automatic slug redirects; manual 301/302 redirects; and checks for missing descriptions, duplicate titles, images without alt text and broken menu links. Links to the live `sitemap.xml` and `robots.txt` are provided.

## Analytics

Page views and visitors over 7/30/90/365 days or a custom range, plus top pages, top products, referrers, devices, countries and inquiry counts. Each chart has a **Show as table** option. Numbers come from the site's own cookieless counter; nothing is estimated or invented. A new site will show low numbers at first.

## Users & Permissions (Super Administrator)

Invite staff by email and choose their role. They set their own password from the invitation. Change roles, disable accounts (this signs the person out immediately), re-enable them, or send a password link. You cannot change your own role.

## Website Settings (Super Administrator)

Business details (name, email, WhatsApp, address, hours), branding (logo, favicon, colours with an automatic contrast check, heading font), inquiry notification recipients and auto-reply, preferences (default sort, products per page, maintenance mode, default share image), and Google Analytics.

## Activity Logs (Super Administrator)

A permanent record of sign-ins and every change: who, what and when. It can be filtered but not edited.

## Backup & Recovery (Super Administrator)

Download content (JSON) and CSV exports, and restore or permanently delete items in the trash. See [DEPLOYMENT.md → Backups](DEPLOYMENT.md#backups) for database and file backups, which must be set up in Supabase.

## My account

Change your name and password, and turn on **two-step verification** with an authenticator app. This is strongly recommended for Super Administrators.
