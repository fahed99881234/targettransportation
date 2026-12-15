# Target Transportation — Next.js site

Next.js (App Router) + TypeScript + Tailwind CSS version of https://www.targettransportation.co,
migrated from WordPress/Elementor. All page URLs are the same as on WordPress (with trailing slash),
so existing Google rankings and links keep working.

## Run locally

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build (all pages are static)
npm start
```

## Backend (Supabase + Resend)

- **Bookings**: the booking form saves each request in Supabase (`bookings` table), emails the team
  (and the customer, if they gave an email) through Resend, and opens WhatsApp with the details.
- **Admin panel**: `/admin/` — log in to see bookings and change their status, and to edit
  service pages and blog posts (rich editor, image upload, SEO fields, FAQs).
- Without the environment variables the site still works: pages come from `src/content/*.json`
  and the booking form only opens WhatsApp.

### One-time setup

1. **Supabase**: create a project → SQL Editor → paste `supabase/schema.sql` → Run.
2. Supabase → Authentication → Users → **Add user** (your admin email + password).
   Then Authentication → Sign In / Providers → turn **off** "Allow new users to sign up".
3. **Resend**: Domains → add `targettransportation.co` and add the DNS records it shows in
   Cloudflare. Then API Keys → create a key.
4. Copy `.env.example` to `.env.local` and fill in the values. Add the same variables in
   Vercel → Settings → Environment Variables, then redeploy.
5. Import the current pages into Supabase once: `npm run seed`
   (`npm run seed -- --force` overwrites pages that already exist in the database).

## Where things are

| What | File |
| --- | --- |
| Phone, WhatsApp, email, address, social links | `src/lib/site.ts` |
| Service list and Services menu | `src/lib/site.ts` (`services`) |
| Homepage | `src/app/page.tsx` |
| About / Services / Contact / Blog pages | `src/app/about`, `services`, `contact`, `blog` |
| Service pages and blog posts (content) | Supabase `pages` table (edit at `/admin/pages/`); fallback `src/content/<slug>.json` |
| Booking save + emails | `src/app/actions/booking.ts`, `src/lib/email.ts` |
| Admin panel | `src/app/admin/` |
| Database schema | `supabase/schema.sql` |
| Template for service pages and posts | `src/app/[slug]/page.tsx` |
| Colors and article styles | `src/app/globals.css` |
| Redirects from old WordPress URLs | `next.config.ts` |
| Images (copied from WordPress) | `public/wp-content/uploads/` |

## Add a new service page

Admin panel → **Pages & Blog** → **+ New page**. Choose a region under "Show in Services menu"
to list it in the menu. The page, sitemap entry and SEO tags are generated automatically.

## Arabic pages (/ar/)

- UI text for both languages: `src/lib/i18n.ts`.
- Arabic route pages: `src/content/ar/<slug>.json`, using the same slug as the English page. Add a file and the page,
  menu entry, sitemap entry and hreflang links (English ⇄ Arabic) appear on the next build.
- Arabic home, services and contact: `src/app/ar/`.
- Arabic pages are not edited from the admin panel yet.

## Re-import from WordPress

While the WordPress site is still online, `../_wp/` contains the export scripts:

```bash
cd ../_wp
curl -o pages.json "https://targettransportation.co/wp-json/wp/v2/pages?per_page=100"
curl -o posts.json "https://targettransportation.co/wp-json/wp/v2/posts?per_page=100"
node convert.js ../web/src/content
node download.js _images.txt ../web/public
```

## Deploy (Vercel, recommended)

1. Push this `web` folder to a GitHub repository.
2. Import it at vercel.com → New Project (framework: Next.js, no settings needed).
3. In Vercel → Domains, add `targettransportation.co` and `www.targettransportation.co`,
   then change the DNS records at your domain registrar as Vercel shows.
4. In Google Search Console, submit `https://www.targettransportation.co/sitemap.xml`.

## Business admin (quotations, invoices, customers, vehicles)

One-time setup: run `supabase/tbms.sql` in Supabase → SQL Editor (after `schema.sql`). It is safe to run again.

- **Overview** (`/admin/`): real numbers only: new website requests, open quotations, accepted value this month, conversion, upcoming trips, activity.
- **Quotations** (`/admin/quotations/`): builder with live A4 preview, up to 4 vehicle options per quotation, fare lines (fixed or %), discounts, VAT, internal cost and profit margin (staff only), cross-border section, English or Arabic document.
  - Status flow: draft → pending approval → approved → sent → viewed → accepted → converted to booking (or rejected / expired / cancelled). Past-validity quotations expire automatically.
  - Editing a quotation that was already sent saves a new revision; earlier revisions stay viewable.
  - Customer link `/q/<token>/`: view, download PDF (browser print → Save as PDF), accept or decline. "Viewed" is recorded only when someone other than a logged-in admin opens it. The team gets an email when the customer answers (needs Resend).
- **Customers** (`/admin/customers/`): CRM profiles with quotation and booking history. Matched by WhatsApp number (digits) or email, so website requests and quotations never create duplicates.
- **Vehicles** (`/admin/vehicles/`): fleet catalogue (photo, capacity, features). Plates and internal notes never appear on quotations.
- **Pricing** (`/admin/pricing/`): rate list with the price per route, vehicle and trip type, plus internal cost and margin. Place names take comma-separated spellings (English and Arabic); "both directions" reuses the price for the return route. The builder's "Price from rate list" button fills a vehicle option from here.
- **Automatic drafts**: every website booking request becomes a **draft** quotation (customer, route, date, passengers, vehicle, cross-border guess), priced from the rate list when the route is there. The team email links to it. Drafts are never sent automatically; switch this off under Settings.
- **Drivers** (`/admin/drivers/`): profile with WhatsApp number, licence and iqama / ID expiry (warnings 30 days before and when expired), usual vehicle, countries they are cleared to cross into, trip history and driver pay this month. A driver with trips is never deleted, only marked "no longer working".
- **Dispatch** (`/admin/dispatch/`): day board (today, tomorrow, any date) of confirmed trips. Pick driver and vehicle, driver pay and instructions. Warns when the driver's licence or ID has expired, they are not cleared for the destination country, or they already have a trip that day. Buttons send the trip sheet to the driver and the driver's name, phone and vehicle (no plate) to the customer on WhatsApp. Trip steps: assigned → driver left → passenger picked up → completed (or no show / cancelled), with times recorded.
- **Invoices** (`/admin/invoices/`): create from an accepted quotation, a confirmed booking, a customer, or blank. Lines (with discount lines), VAT, due date, English or Arabic.
  - A **draft** can be edited and has no number; **Issue** gives it the next `INV-YYYY-NNNNN` number and locks it. A wrong issued invoice is **voided** with a reason (after refunding any payment), never deleted.
  - **Payments and refunds** get their own receipt numbers (`RCT-…`, `RFD-…`), with method, reference and date. Status (unpaid, partly paid, paid, refunded) and balance are calculated from them. The list shows invoiced, collected, outstanding and overdue totals per currency.
  - Customer link `/i/<token>/` shows the invoice (PDF download) and its receipts (`/i/<token>/r/<receipt>/`). Drafts are never shown to customers.
  - When the company VAT number is set in Settings and VAT > 0, the document is a **Tax Invoice** with the ZATCA phase-1 QR code (seller, VAT no., time, total, VAT). Phase-2 (Fatoora portal) integration is not built.
- **Receipts** (`/admin/receipts/`): every payment and refund with search, date (today / this month), method and type filters, and totals received, refunded and net per currency and per payment method (cash, bank…). Each receipt can be opened as PDF or sent on WhatsApp or by email.
  - **New receipt** (`/admin/receipts/new/`, or "Cash receipt" on a booking): for money received without an invoice first. It saves a paid invoice and the receipt together, so the totals stay complete. With VAT, the amount is treated as VAT-inclusive and split.
  - The receipt voucher (English / Arabic) shows the amount in words ("… Only" / "فقط … لا غير"), what it was for, an account summary with "Paid in full", and customer and company signature lines.
- **Expenses** (`/admin/expenses/`): fuel, tolls, border fees, maintenance, salaries… by month, with totals per category, optional vehicle and driver. Driver pay entered on trips (Dispatch) is counted separately and must not be entered again here.
- **Reports** (`/admin/reports/`): for any dates (this month, last month, this year, last 12 months, custom): profit = sales invoiced (without VAT) − driver pay − expenses, and cash in − out; month by month; top routes, vehicles, drivers, customers; expenses by category; who owes money; trip and quotation counts. CSV downloads (Excel) for invoices, payments, expenses and trips.
- **Staff & roles** (`/admin/staff/`): owners are the emails in `ADMIN_EMAILS`. Add other people with a role and a first password: **Manager** (everything), **Sales** (quotations, bookings, customers, pricing, vehicles), **Accounts** (invoices, receipts, expenses, reports, customers, bookings), **Dispatcher** (bookings, dispatch, drivers, vehicles). Each page and action checks the role (`src/lib/roles.ts`); the menu shows only what the role may open.
- **My account** (`/admin/account/`): change password, and turn on **two-step login** (authenticator app, TOTP). After that the 6-digit code is asked after the password. Needs TOTP enabled in Supabase → Authentication → Multi-Factor (on by default).
- **Settings** (`/admin/settings/`): company details, colours, logo, VAT %, validity, default inclusions / terms (English and Arabic), invoice due days and bank details.

Money is stored as integers in minor units (halalas, fils) — see `src/lib/quote.ts`. Every important action is written to `audit_logs`.

Not built yet: ZATCA phase-2 e-invoicing (needs ZATCA onboarding), WhatsApp Business API sending (needs a Meta account and approved templates), PDF files made on the server.
