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
